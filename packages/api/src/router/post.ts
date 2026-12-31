import { requireImageReferenceAccess } from "../storage/delivery"
import { listPostActivity } from "../post/activity"
import { postActivitySchema } from "../validators/post"
import { setPostVote, togglePostVote } from "../post/voting"
import { listPublicVoters, listRecentVoters } from "../post/voters"
import { requirePostAccess, findSimilarVisiblePosts } from "../post/access"
import { eq, and, sql, isNull, ilike, or, inArray, type SQL } from "drizzle-orm"
import { j, privateProcedure, publicProcedure } from "../jstack"
import { vote, post, workspace, board, postTag, workspaceMember, postReport, postMerge, comment, activityLog, tag, user } from "@featul/db"
import { votePostSchema, createPostSchema, updatePostSchema, byIdSchema, reportPostSchema, getSimilarSchema, mergePostSchema, mergeHerePostSchema, searchMergeCandidatesSchema, transcribePostAudioSchema, setMemberVoteSchema } from "../validators/post"
import { HTTPException } from "hono/http-exception"
import { auth } from "@featul/auth"
import { headers } from "next/headers"
import { mapPermissions } from "../shared/permissions"
import { canModerateWorkspace, getWorkspaceAccessPlan, hasActiveWorkspaceAccess, requireActiveWorkspaceMemberBySlug } from "../shared/access"
import { reserveVoiceTranscription } from "./comment/voice-quota"
import { transcribeOpenRouterAudio } from "../services/openrouter"
import { applyRateLimitHeaders, limitCommentTranscribe } from "../services/ratelimiter"
import { createPostAtomically } from "../post/creation"
import { mergePostInto, mergeWouldPublish, PRIVATE_MERGE_MESSAGE } from "../post/merge"
import { notifyPostStatusChange } from "../status/notify"
import { normalizeStatus } from "../shared/status"
import { enforceTrustedBrowserOrigin } from "../request/origin"
import { getRequestFingerprint } from "../request/fingerprint"
import { ACTIVITY_ACTIONS } from "../activity/actions"
import type { RequestCarrier } from "../types/post"
import { mergePostMetadata, resolvePostImageFields, listPostImageUrls, droppedImageUrls } from "../storage/images"
import { deleteUnreferencedImageUrls } from "../storage/delete"
import { foldTextEdit, withDescriptionFormat } from "../post/edits"
import { assertPostImageFields } from "../storage/urls"

type PostMetadata = NonNullable<(typeof post.$inferInsert)["metadata"]>

function getRequestFromContext(c: unknown): Request {
  const carrier = c as RequestCarrier
  if (carrier.req?.raw instanceof Request) {
    return carrier.req.raw
  }
  if (carrier.request instanceof Request) {
    return carrier.request
  }
  throw new Error("Expected request on router context")
}

async function getRequestHeaders(c: unknown): Promise<Headers> {
  try {
    return getRequestFromContext(c).headers
  } catch {
    return await headers()
  }
}

async function getOptionalSessionUserId(c: unknown): Promise<string | null> {
  try {
    const session = await auth.api.getSession({
      headers: await getRequestHeaders(c),
    })
    return session?.user?.id ?? null
  } catch (_error) {
    // Public routes are expected to run without a readable session sometimes.
    return null
  }
}

type TagSummary = { id: string; name: string | null; color: string | null; slug: string | null }

async function resolveWorkspaceTags(
  db: any,
  workspaceId: string,
  tagIds: string[] | undefined,
): Promise<{ ids: string[]; summaries: TagSummary[] }> {
  const unique = [...new Set((tagIds || []).map(String).filter(Boolean))]
  if (unique.length === 0) return { ids: [], summaries: [] }

  const rows = await db
    .select({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      slug: tag.slug,
    })
    .from(tag)
    .where(and(eq(tag.workspaceId, workspaceId), inArray(tag.id, unique)))

  return {
    ids: rows.map((row: { id: string }) => String(row.id)),
    summaries: rows.map((row: TagSummary) => ({
      id: String(row.id),
      name: row.name,
      color: row.color || null,
      slug: row.slug || null,
    })),
  }
}

function buildTitleSearchCondition(title: string): SQL {
  const words = title.trim().split(/\s+/).filter((word) => word.length > 2)
  if (words.length === 0) {
    return ilike(post.title, `%${title}%`)
  }

  return (
    or(
      ilike(post.title, `%${title}%`),
      ...words.map((word) => ilike(post.title, `%${word}%`))
    ) ?? ilike(post.title, `%${title}%`)
  )
}

export function createPostRouter() {
  return j.router({
    activity: publicProcedure
      .input(postActivitySchema)
      .get(async ({ ctx, input, c }) => {
        c.header("Cache-Control", "private, no-store")
        const userId = await getOptionalSessionUserId(c)
        return c.superjson(await listPostActivity(ctx.db, input, userId))
      }),
    create: publicProcedure
      .input(createPostSchema)
      .post(async ({ ctx, input, c }) => {
        const request = getRequestFromContext(c)
        enforceTrustedBrowserOrigin(request)
        const { title, content, image, images, workspaceSlug, boardSlug, fingerprint, roadmapStatus, tags, authorId, isPrivate } = input

        const userId = await getOptionalSessionUserId(c)

        const anonymousFingerprint = !userId
          ? getRequestFingerprint(request, fingerprint)
          : undefined

        // Resolve Workspace
        const [ws] = await ctx.db
          .select({ id: workspace.id, ownerId: workspace.ownerId })
          .from(workspace)
          .where(and(eq(workspace.slug, workspaceSlug), eq(workspace.isActive, true)))
          .limit(1)
        if (!ws) throw new HTTPException(404, { message: "Workspace not found" })

        // Resolve Board
        const [b] = await ctx.db
          .select({ id: board.id, allowAnonymous: board.allowAnonymous, isPublic: board.isPublic, isVisible: board.isVisible })
          .from(board)
          .where(and(eq(board.workspaceId, ws.id), eq(board.slug, boardSlug), eq(board.isActive, true), eq(board.isSystem, false)))
          .limit(1)
        if (!b) throw new HTTPException(404, { message: "Board not found" })

        // Enforce server-side surface access:
        // - private/workspace-only boards: active workspace members only
        // - public boards: preserve anonymous + fingerprint rules
        let isWorkspaceMember = false
        if (userId) {
          if (ws.ownerId === userId) {
            isWorkspaceMember = true
          } else {
            const [member] = await ctx.db
              .select({ id: workspaceMember.id })
              .from(workspaceMember)
              .where(
                and(
                  eq(workspaceMember.workspaceId, ws.id),
                  eq(workspaceMember.userId, userId),
                  eq(workspaceMember.isActive, true)
                )
              )
              .limit(1)
            isWorkspaceMember = Boolean(member?.id)
          }
        }

        if (!b.isPublic || !b.isVisible) {
          if (!userId) {
            throw new HTTPException(401, { message: "Please sign in to submit a post in this workspace" })
          }
          if (!isWorkspaceMember) {
            throw new HTTPException(403, { message: "Only workspace members can submit posts in this board" })
          }
        } else if (!userId) {
          if (!b.allowAnonymous) {
            throw new HTTPException(401, { message: "Please sign in to submit a post on this board" })
          }
          if (!anonymousFingerprint) {
            throw new HTTPException(400, { message: "Fingerprint required for anonymous posting" })
          }
        }

        // Generate slug
        const slugBase = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        const randomSuffix = Math.random().toString(36).substring(2, 8)
        const slug = slugBase ? `${slugBase}-${randomSuffix}` : `post-${randomSuffix}`

        const imageFields = resolvePostImageFields({ image, images }) ?? {
          image: image ?? null,
          attachments: [],
        }
        assertPostImageFields(imageFields, workspaceSlug)
        await requireImageReferenceAccess(ctx.db, [imageFields.image, ...imageFields.attachments.map(a => a.url)].filter((url): url is string => Boolean(url)), userId)

        // Public submitters cannot set roadmap status. NEXT-AUTH-001.
        const isModerator = await canModerateWorkspace(ctx, ws.id, ws.ownerId, userId)
        const nextStatus = isModerator && roadmapStatus ? roadmapStatus : "pending"
        const resolvedTags = isModerator
          ? await resolveWorkspaceTags(ctx.db, ws.id, tags)
          : { ids: [] as string[], summaries: [] as TagSummary[] }

        // Posting as someone else: moderators only, and only as a current member of this workspace.
        const onBehalfOf = authorId && authorId !== userId ? authorId : null
        if (onBehalfOf) {
          if (!isModerator) {
            throw new HTTPException(403, { message: "You can't post as another member" })
          }
          if (!(await hasActiveWorkspaceAccess(ctx, ws.id, ws.ownerId, onBehalfOf))) {
            throw new HTTPException(400, { message: "That person is not a member of this workspace" })
          }
        }
        const postAuthorId = onBehalfOf ?? userId ?? null

        const newPost = await createPostAtomically(ctx.db, {
          workspaceId: ws.id,
          values: {
            boardId: b.id, title, content, image: imageFields.image, slug,
            authorId: postAuthorId, isAnonymous: !userId, source: "board",
            metadata: mergePostMetadata(
              !userId ? { fingerprint: anonymousFingerprint } : undefined,
              imageFields.attachments,
            ) as PostMetadata | undefined,
            roadmapStatus: nextStatus,
            // Public submitters can't hide a post from the portal they posted it on.
            isPrivate: isModerator && Boolean(isPrivate),
          },
          voter: { userId: postAuthorId, fingerprint: userId ? null : anonymousFingerprint || null },
          tagIds: resolvedTags.ids,
          activity: {
            workspaceId: ws.id, userId, action: ACTIVITY_ACTIONS.POST_CREATED,
            actionType: "create", entity: "post", title,
            metadata: {
              boardId: b.id, slug, roadmapStatus: nextStatus,
              tagIds: resolvedTags.ids, tags: resolvedTags.summaries, isAnonymous: !userId,
              ...(onBehalfOf ? { authorId: onBehalfOf } : {}),
            },
          },
        })

        return c.superjson({ post: newPost })
      }),

    // Voice typing: turns a short recording into text for the new post box.
    transcribe: privateProcedure
      .input(transcribePostAudioSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw)
        const userId = String(ctx.session.user.id || "")
        const ws = await requireActiveWorkspaceMemberBySlug(ctx, input.workspaceSlug)
        applyRateLimitHeaders(
          c,
          await limitCommentTranscribe(userId),
          "Too many voice requests. Please try again shortly.",
        )

        const refund = await reserveVoiceTranscription(ws.id, await getWorkspaceAccessPlan(ws.id))
        let text: string
        try {
          text = await transcribeOpenRouterAudio(input.audio, input.format)
        } catch (error) {
          await refund()
          throw error
        }
        return c.superjson({ text })
      }),

    update: privateProcedure
      .input(updatePostSchema)
      .post(async ({ ctx, input, c }) => {
        const { postId, title, content, image, images, boardSlug, roadmapStatus, tags, format } = input
        const userId = ctx.session.user.id
        await requirePostAccess(ctx.db, postId, userId, { allowUnpublishedForMembers: true })

        // Get existing post
        const [existingPost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)

        if (!existingPost) {
          throw new HTTPException(404, { message: "Post not found" })
        }

        const [boardWorkspace] = await ctx.db
          .select({
            workspaceId: workspace.id,
            ownerId: workspace.ownerId,
            slug: workspace.slug,
            boardName: board.name,
          })
          .from(board)
          .innerJoin(workspace, eq(workspace.id, board.workspaceId))
          .where(eq(board.id, existingPost.boardId))
          .limit(1)

        if (!boardWorkspace) {
          throw new HTTPException(404, { message: "Workspace not found" })
        }

        const isModerator = await canModerateWorkspace(
          ctx,
          boardWorkspace.workspaceId,
          boardWorkspace.ownerId,
          userId,
        )
        const isAuthor = existingPost.authorId === userId

        if (!isModerator) {
          if (!isAuthor) {
            throw new HTTPException(403, { message: "You don't have permission to edit this post" })
          }
          if (existingPost.isLocked) {
            throw new HTTPException(403, { message: "This post is locked" })
          }
        }

        // Authors may change title/content/images only. Moderators may also move board, status, and tags.
        let boardName = boardWorkspace.boardName
        let boardId = existingPost.boardId
        let nextStatus = existingPost.roadmapStatus
        let applyTags = false
        let resolvedTagIds: string[] = []

        if (isModerator) {
          if (boardSlug) {
            const [nextBoard] = await ctx.db
              .select({ id: board.id, name: board.name })
              .from(board)
              .where(and(
                eq(board.workspaceId, boardWorkspace.workspaceId),
                eq(board.slug, boardSlug)
              ))
              .limit(1)
            if (nextBoard) {
              boardId = nextBoard.id
              boardName = nextBoard.name
            }
          }
          if (roadmapStatus !== undefined) {
            nextStatus = roadmapStatus
          }
          if (tags) {
            applyTags = true
            resolvedTagIds = (await resolveWorkspaceTags(ctx.db, boardWorkspace.workspaceId, tags)).ids
          }
        }

        const imageFields = resolvePostImageFields({ image, images })
        assertPostImageFields(imageFields, boardWorkspace.slug)
        if (imageFields) await requireImageReferenceAccess(ctx.db, [imageFields.image, ...imageFields.attachments.map(a => a.url)].filter((url): url is string => Boolean(url)), userId)
        const nextImage =
          imageFields ? imageFields.image : existingPost.image
        const mergedMetadata = imageFields
          ? mergePostMetadata(
              (existingPost.metadata as Record<string, unknown> | null) ?? undefined,
              imageFields.attachments
            )
          : existingPost.metadata
        const nextMetadata = withDescriptionFormat(mergedMetadata, format)

        const previousImageUrls = listPostImageUrls(
          existingPost.image,
          existingPost.metadata
        )
        const nextImageUrls = listPostImageUrls(nextImage, nextMetadata)
        const removedImageUrls = droppedImageUrls(previousImageUrls, nextImageUrls)

        // Update Post
        const [updatedPost] = await ctx.db
          .update(post)
          .set({
            title: title ?? existingPost.title,
            content: content ?? existingPost.content,
            image: nextImage,
            metadata: nextMetadata as PostMetadata | undefined,
            boardId,
            roadmapStatus: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(post.id, postId))
          .returning()

        let tagSummaries: Array<{ id: string; name: string | null; color: string | null; slug: string | null }> = []
        let previousTagSummaries: Array<{ id: string; name: string | null; color: string | null; slug: string | null }> = []
        let addedTags: Array<{ id: string; name: string | null; color: string | null; slug: string | null }> = []
        let removedTags: Array<{ id: string; name: string | null; color: string | null; slug: string | null }> = []

        if (applyTags) {
          const previousTagRows = await ctx.db
            .select({
              id: tag.id,
              name: tag.name,
              color: tag.color,
              slug: tag.slug,
            })
            .from(postTag)
            .innerJoin(tag, eq(postTag.tagId, tag.id))
            .where(eq(postTag.postId, postId))

          previousTagSummaries = previousTagRows.map((t: { id: string; name: string | null; color: string | null; slug: string | null }) => ({
            id: String(t.id),
            name: t.name,
            color: t.color || null,
            slug: t.slug || null,
          }))

          await ctx.db.delete(postTag).where(eq(postTag.postId, postId))

          if (resolvedTagIds.length > 0) {
            await ctx.db.insert(postTag).values(
              resolvedTagIds.map((tagId) => ({
                postId,
                tagId,
              }))
            )

            const tagRows = await ctx.db
              .select({
                id: tag.id,
                name: tag.name,
                color: tag.color,
                slug: tag.slug,
              })
              .from(tag)
              .where(inArray(tag.id, resolvedTagIds))

            tagSummaries = tagRows.map((t: { id: string; name: string | null; color: string | null; slug: string | null }) => ({
              id: String(t.id),
              name: t.name,
              color: t.color || null,
              slug: t.slug || null,
            }))

            const previousIds = new Set(previousTagSummaries.map((t) => t.id))
            const nextIds = new Set(resolvedTagIds)

            addedTags = tagSummaries.filter((t) => !previousIds.has(t.id))
            removedTags = previousTagSummaries.filter((t) => !nextIds.has(t.id))
          } else {
            removedTags = previousTagSummaries
          }
        }

        const statusChanged = isModerator && roadmapStatus !== undefined
        const fromStatus = statusChanged ? existingPost.roadmapStatus : null
        const toStatus = statusChanged ? nextStatus : updatedPost.roadmapStatus

        // Autosave sends a title or description change every few seconds. Fold those into
        // the author's last text-only edit from the past few minutes instead of logging each.
        const textOnly =
          !imageFields && !applyTags && boardId === existingPost.boardId && roadmapStatus === undefined
        if (textOnly && (await foldTextEdit(ctx.db, { postId, userId, existingPost, title, content, nextTitle: updatedPost.title }))) {
          return c.superjson({ post: updatedPost })
        }

        await ctx.db.insert(activityLog).values({
          workspaceId: boardWorkspace.workspaceId,
          userId,
          action: ACTIVITY_ACTIONS.POST_UPDATED,
          actionType: "update",
          entity: "post",
          entityId: String(updatedPost.id),
          title: updatedPost.title,
          metadata: {
            boardId,
            roadmapStatus: toStatus,
            fromStatus,
            toStatus,
            previousTitle: title !== undefined && title !== existingPost.title ? existingPost.title : undefined,
            nextTitle: title !== undefined && title !== existingPost.title ? title : undefined,
            previousContent: content !== undefined && content !== existingPost.content ? existingPost.content : undefined,
            nextContent: content !== undefined && content !== existingPost.content ? content : undefined,
            fromBoardName: boardId !== existingPost.boardId ? boardWorkspace.boardName : undefined,
            toBoardName: boardId !== existingPost.boardId ? boardName : undefined,
            imagesAdded: nextImageUrls.filter(url => !previousImageUrls.includes(url)).length,
            imagesRemoved: removedImageUrls.length,
            hasTitleChange: title !== undefined && title !== existingPost.title,
            hasContentChange: content !== undefined && content !== existingPost.content,
            hasTagsChange: applyTags,
            hasTagsAdded: addedTags.length > 0,
            hasTagsRemoved: removedTags.length > 0,
            tagIds: applyTags ? resolvedTagIds : undefined,
            tags: tagSummaries,
            addedTags,
            removedTags,
          },
        })

        if (
          statusChanged &&
          normalizeStatus(existingPost.roadmapStatus || "pending") !==
            normalizeStatus(nextStatus)
        ) {
          await notifyPostStatusChange({
            db: ctx.db,
            postId,
            fromStatus: existingPost.roadmapStatus,
            toStatus: nextStatus,
            actorUserId: userId,
          })
        }

        await deleteUnreferencedImageUrls(ctx.db, removedImageUrls)

        return c.superjson({ post: updatedPost })
      }),

    delete: privateProcedure
      .input(byIdSchema)
      .post(async ({ ctx, input, c }) => {
        const { postId } = input
        const userId = ctx.session.user.id
        await requirePostAccess(ctx.db, postId, userId, { allowUnpublishedForMembers: true })

        // Get existing post
        const [existingPost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)

        if (!existingPost) {
          throw new HTTPException(404, { message: "Post not found" })
        }

        // Check ownership and permissions
        let allowed = existingPost.authorId === userId
        if (!allowed) {
          // Fetch workspace and check if user is admin/owner
          const [b] = await ctx.db
            .select({ workspaceId: board.workspaceId })
            .from(board)
            .where(eq(board.id, existingPost.boardId))
            .limit(1)

          if (b) {
            const [ws] = await ctx.db
              .select({ ownerId: workspace.ownerId })
              .from(workspace)
              .where(eq(workspace.id, b.workspaceId))
              .limit(1)

            if (ws) {
              if (ws.ownerId === userId) {
                allowed = true
              } else {
                const [member] = await ctx.db
                  .select({ role: workspaceMember.role })
                  .from(workspaceMember)
                  .where(and(eq(workspaceMember.workspaceId, b.workspaceId), eq(workspaceMember.userId, userId), eq(workspaceMember.isActive, true)))
                  .limit(1)

                if (member) {
                  const perms = mapPermissions(member.role)
                  if (perms.canModerateAllBoards) {
                    allowed = true
                  }
                }
              }
            }
          }
        }

        if (!allowed) {
          throw new HTTPException(403, { message: "You don't have permission to delete this post" })
        }

        const [boardRow] = await ctx.db
          .select({ workspaceId: board.workspaceId })
          .from(board)
          .where(eq(board.id, existingPost.boardId))
          .limit(1)

        await ctx.db.delete(post).where(eq(post.id, postId))

        await deleteUnreferencedImageUrls(
          ctx.db,
          listPostImageUrls(existingPost.image, existingPost.metadata)
        )

        if (boardRow) {
          await ctx.db.insert(activityLog).values({
            workspaceId: boardRow.workspaceId,
            userId,
            action: ACTIVITY_ACTIONS.POST_DELETED,
            actionType: "delete",
            entity: "post",
            entityId: String(postId),
            title: existingPost.title,
            metadata: {
              boardId: existingPost.boardId,
              slug: existingPost.slug,
              roadmapStatus: existingPost.roadmapStatus,
            },
          })
        }

        return c.superjson({ success: true })
      }),

    report: privateProcedure
      .input(reportPostSchema)
      .post(async ({ ctx, input, c }) => {
        const { postId, reason, description } = input
        const userId = ctx.session.user.id

        // Same 404 for missing and not-visible posts (private boards, drafts).
        const target = await requirePostAccess(ctx.db, postId, userId, { allowUnpublishedForMembers: true })

        const [existingPost] = await ctx.db
          .select({ slug: post.slug })
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)

        // One report per reporter: repeats succeed silently without re-notifying.
        const [created] = await ctx.db
          .insert(postReport)
          .values({
            postId,
            reportedBy: userId,
            reason,
            description: description || null,
            status: "pending",
          })
          .onConflictDoNothing()
          .returning({ id: postReport.id })

        if (!created) {
          return c.superjson({ success: true })
        }

        // Count total reports
        const [{ count }] = await ctx.db
          .select({ count: sql<number>`count(*)` })
          .from(postReport)
          .where(eq(postReport.postId, postId))

        const reportCount = Number(count)

        await ctx.db.insert(activityLog).values({
          workspaceId: target.workspaceId,
          userId,
          action: ACTIVITY_ACTIONS.POST_REPORTED,
          actionType: "create",
          entity: "post",
          entityId: String(postId),
          title: target.title,
          metadata: {
            reason,
            hasDescription: Boolean(description),
            roadmapStatus: target.roadmapStatus,
            slug: existingPost?.slug,
            reportCount
          },
        })

        // Send Email to Workspace Owner
        const [ws] = await ctx.db
          .select({
            name: workspace.name,
            slug: workspace.slug,
            ownerId: workspace.ownerId
          })
          .from(workspace)
          .where(eq(workspace.id, target.workspaceId))
          .limit(1)

        if (ws) {
          const [owner] = await ctx.db
            .select({ email: user.email })
            .from(user)
            .where(eq(user.id, ws.ownerId))
            .limit(1)

          if (owner && owner.email) {
            const { sendReportEmail } = await import("@featul/auth")
            await sendReportEmail(owner.email, {
              workspaceName: ws.name,
              itemName: target.title,
              itemUrl: `https://${ws.slug}.featul.com/board/p/${existingPost?.slug ?? ""}`,
              itemType: "post",
              reason,
              description,
              reportCount
            })
          }
        }

        return c.superjson({ success: true })
      }),

    vote: publicProcedure
      .input(votePostSchema)
      .post(async ({ ctx, input, c }) => {
        const request = getRequestFromContext(c)
        enforceTrustedBrowserOrigin(request)
        const { postId, fingerprint } = input

        const userId = await getOptionalSessionUserId(c)

        const effectiveFingerprint = !userId
          ? getRequestFingerprint(request, fingerprint)
          : undefined

        if (!userId && !effectiveFingerprint) {
          throw new HTTPException(400, { message: "Missing identification" })
        }

        const targetPost = await requirePostAccess(ctx.db, postId, userId)
        if (!userId) {
          const [settings] = await ctx.db
            .select({ allowAnonymous: board.allowAnonymous })
            .from(post)
            .innerJoin(board, eq(post.boardId, board.id))
            .where(eq(post.id, postId))
            .limit(1)
          if (!settings?.allowAnonymous) {
            throw new HTTPException(401, { message: "Please sign in to vote on this board" })
          }
        }
        return c.superjson(await togglePostVote(ctx.db, postId, { userId, fingerprint: effectiveFingerprint }, {
          workspaceId: targetPost.workspaceId, title: targetPost.title,
          metadata: { roadmapStatus: targetPost.roadmapStatus },
        }))
      }),

    getSimilar: publicProcedure
      .input(getSimilarSchema)
      .get(async ({ ctx, input, c }) => {
        const { title, boardSlug, workspaceSlug } = input

        const userId = await getOptionalSessionUserId(c)
        const posts = await findSimilarVisiblePosts(ctx.db, workspaceSlug, boardSlug, userId, buildTitleSearchCondition(title), { includePrivate: input.surface === "workspace" })
        return c.superjson({ posts })
      }),

    recentVoters: privateProcedure
      .input(byIdSchema)
      .get(async ({ ctx, input, c }) => {
        c.header("Cache-Control", "private, no-store")
        return c.superjson(await listRecentVoters(ctx.db, input.postId, String(ctx.session.user.id)))
      }),

    // The latest upvoters of a public post, shown beside its upvote button on the portal.
    publicVoters: publicProcedure
      .input(byIdSchema)
      .get(async ({ ctx, input, c }) => {
        const userId = await getOptionalSessionUserId(c)
        await requirePostAccess(ctx.db, input.postId, userId)
        c.header("Cache-Control", "private, no-store")
        const voters = await listPublicVoters(ctx.db, [input.postId])
        return c.superjson({ voters: voters[input.postId] ?? [] })
      }),

    // The team adding or removing a member's upvote for them.
    setMemberVote: privateProcedure
      .input(setMemberVoteSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw)
        const actorId = String(ctx.session.user.id)
        const target = await requirePostAccess(ctx.db, input.postId, actorId, { allowUnpublishedForMembers: true })
        if (!(await canModerateWorkspace(ctx, target.workspaceId, target.ownerId, actorId))) {
          throw new HTTPException(403, { message: "You can't vote for another member" })
        }
        if (!(await hasActiveWorkspaceAccess(ctx, target.workspaceId, target.ownerId, input.userId))) {
          throw new HTTPException(400, { message: "That person is not a member of this workspace" })
        }
        return c.superjson(await setPostVote(ctx.db, input.postId, input.userId, input.voted, {
          workspaceId: target.workspaceId, actorId, title: target.title,
        }))
      }),

    getVoteStatus: publicProcedure
      .input(votePostSchema)
      .get(async ({ ctx, input, c }) => {
        const { postId, fingerprint } = input
        const request = getRequestFromContext(c)

        const userId = await getOptionalSessionUserId(c)

        await requirePostAccess(ctx.db, postId, userId)

        let hasVoted = false

        if (userId) {
          const [existing] = await ctx.db
            .select({ id: vote.id })
            .from(vote)
            .where(and(eq(vote.postId, postId), eq(vote.userId, userId)))
            .limit(1)
          hasVoted = !!existing
        } else {
          const anonymousFingerprint = getRequestFingerprint(request, fingerprint)
          const [existing] = await ctx.db
            .select({ id: vote.id })
            .from(vote)
            .where(and(eq(vote.postId, postId), isNull(vote.userId), eq(vote.fingerprint, anonymousFingerprint)))
            .limit(1)
          hasVoted = !!existing
        }

        return c.superjson({ hasVoted })
      }),

    merge: privateProcedure
      .input(mergePostSchema)
      .post(async ({ ctx, input, c }) => {
        const { postId, targetPostId, mergeType, reason } = input
        const userId = ctx.session.user.id

        // Get both posts
        const [sourcePost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)

        const [targetPost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, targetPostId))
          .limit(1)

        if (!sourcePost || !targetPost) {
          throw new HTTPException(404, { message: "One or both posts not found" })
        }

        if (sourcePost.id === targetPost.id) {
          throw new HTTPException(400, { message: "Cannot merge a post with itself" })
        }

        // Check permissions - user must be able to moderate both posts
        const [sourceBoard] = await ctx.db
          .select({ workspaceId: board.workspaceId })
          .from(board)
          .where(eq(board.id, sourcePost.boardId))
          .limit(1)

        const [targetBoard] = await ctx.db
          .select({ workspaceId: board.workspaceId })
          .from(board)
          .where(eq(board.id, targetPost.boardId))
          .limit(1)

        if (!sourceBoard || !targetBoard) {
          throw new HTTPException(404, { message: "Board not found" })
        }

        if (sourceBoard.workspaceId !== targetBoard.workspaceId) {
          throw new HTTPException(400, { message: "Cannot merge posts from different workspaces" })
        }

        // Check workspace permissions
        const [ws] = await ctx.db
          .select({ id: workspace.id, ownerId: workspace.ownerId })
          .from(workspace)
          .where(eq(workspace.id, sourceBoard.workspaceId))
          .limit(1)

        if (!ws) {
          throw new HTTPException(404, { message: "Workspace not found" })
        }

        let allowed = ws.ownerId === userId
        if (!allowed) {
          const [member] = await ctx.db
            .select({ role: workspaceMember.role })
            .from(workspaceMember)
            .where(and(eq(workspaceMember.workspaceId, sourceBoard.workspaceId), eq(workspaceMember.userId, userId), eq(workspaceMember.isActive, true)))
            .limit(1)

          if (member) {
            const perms = mapPermissions(member.role)
            if (perms.canModerateAllBoards) {
              allowed = true
            }
          }
        }

        if (!allowed) {
          throw new HTTPException(403, { message: "You don't have permission to merge posts" })
        }

        if (mergeWouldPublish(sourcePost, targetPost)) {
          throw new HTTPException(400, { message: PRIVATE_MERGE_MESSAGE })
        }

        const mergeRecord = await mergePostInto(ctx.db, {
          sourcePost,
          targetPost,
          workspaceId: ws.id,
          userId,
          mergeType,
          reason,
        })

        if (!mergeRecord) {
          throw new HTTPException(400, { message: "These posts are already merged" })
        }

        return c.superjson({ success: true, merge: mergeRecord })
      }),

    mergeHere: privateProcedure
      .input(mergeHerePostSchema)
      .post(async ({ ctx, input, c }) => {
        const { postId, sourcePostIds, reason } = input
        const userId = ctx.session.user.id

        // Resolve target post
        const [targetPost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)
        if (!targetPost) throw new HTTPException(404, { message: "Target post not found" })

        const [targetBoard] = await ctx.db
          .select({ workspaceId: board.workspaceId })
          .from(board)
          .where(eq(board.id, targetPost.boardId))
          .limit(1)
        if (!targetBoard) throw new HTTPException(404, { message: "Board not found" })

        const [ws] = await ctx.db
          .select({ id: workspace.id, ownerId: workspace.ownerId })
          .from(workspace)
          .where(eq(workspace.id, targetBoard.workspaceId))
          .limit(1)
        if (!ws) throw new HTTPException(404, { message: "Workspace not found" })

        let allowed = ws.ownerId === userId
        if (!allowed) {
          const [member] = await ctx.db
            .select({ role: workspaceMember.role })
            .from(workspaceMember)
            .where(and(eq(workspaceMember.workspaceId, targetBoard.workspaceId), eq(workspaceMember.userId, userId), eq(workspaceMember.isActive, true)))
            .limit(1)
          if (member) {
            const perms = mapPermissions(member.role)
            if (perms.canModerateAllBoards) {
              allowed = true
            }
          }
        }
        if (!allowed) throw new HTTPException(403, { message: "You don't have permission to merge posts" })

        // Refuse before merging anything, so a batch never half-applies.
        if (!targetPost.isPrivate && sourcePostIds.length > 0) {
          const [privateSource] = await ctx.db
            .select({ id: post.id })
            .from(post)
            .innerJoin(board, eq(post.boardId, board.id))
            .where(and(inArray(post.id, sourcePostIds), eq(board.workspaceId, ws.id), eq(post.isPrivate, true)))
            .limit(1)
          if (privateSource) throw new HTTPException(400, { message: PRIVATE_MERGE_MESSAGE })
        }

        // Process each source post
        for (const sourceId of sourcePostIds) {
          if (sourceId === postId) continue

          const [sourcePost] = await ctx.db
            .select()
            .from(post)
            .where(eq(post.id, sourceId))
            .limit(1)
          if (!sourcePost) continue

          const [sourceBoard] = await ctx.db
            .select({ workspaceId: board.workspaceId })
            .from(board)
            .where(eq(board.id, sourcePost.boardId))
            .limit(1)
          if (!sourceBoard) continue
          if (sourceBoard.workspaceId !== targetBoard.workspaceId) continue

          // Skip if already merged
          const [existingMerge] = await ctx.db
            .select()
            .from(postMerge)
            .where(and(eq(postMerge.sourcePostId, sourcePost.id), eq(postMerge.targetPostId, targetPost.id)))
            .limit(1)
          if (existingMerge) continue

          // Create merge record
          await ctx.db.insert(postMerge).values({
            sourcePostId: sourcePost.id,
            targetPostId: targetPost.id,
            mergedBy: userId,
            mergeType: 'merge_here',
            reason: reason || null,
            metadata: {
              consolidatedVotes: true,
              transferredComments: true,
              transferredTags: true,
            }
          })

          // Consolidate votes into target
          await ctx.db
            .update(post)
            .set({
              upvotes: sql`${post.upvotes} + ${sourcePost.upvotes}`
            })
            .where(eq(post.id, targetPost.id))

          // Archive the source post
          await ctx.db
            .update(post)
            .set({
              status: 'archived',
              duplicateOfId: targetPost.id
            })
            .where(eq(post.id, sourcePost.id))

          // Transfer comments
          await ctx.db
            .update(comment)
            .set({ postId: targetPost.id })
            .where(eq(comment.postId, sourcePost.id))

          // Transfer tags avoiding duplicates
          const sourceTags = await ctx.db
            .select({ tagId: postTag.tagId })
            .from(postTag)
            .where(eq(postTag.postId, sourcePost.id))

          const targetTags = await ctx.db
            .select({ tagId: postTag.tagId })
            .from(postTag)
            .where(eq(postTag.postId, targetPost.id))

          const targetTagIds = new Set((targetTags as Array<{ tagId: string }>).map((t) => t.tagId))
          const tagsToTransfer = (sourceTags as Array<{ tagId: string }>).filter((st) => !targetTagIds.has(st.tagId))

          if (tagsToTransfer.length > 0) {
            await ctx.db.insert(postTag).values(
              (tagsToTransfer as Array<{ tagId: string }>).map((st) => ({
                postId: targetPost.id,
                tagId: st.tagId,
              }))
            )
          }

          await ctx.db.insert(activityLog).values({
            workspaceId: ws.id,
            userId,
            action: ACTIVITY_ACTIONS.POST_MERGED,
            actionType: "update",
            entity: "post",
            entityId: String(targetPost.id),
            title: targetPost.title,
            metadata: {
              sourcePostId: sourcePost.id,
              sourcePostTitle: sourcePost.title,
              mergeType: "merge_here",
              reason: reason || null,
            },
          })
        }

        return c.superjson({ success: true })
      }),

    searchMergeCandidates: privateProcedure
      .input(searchMergeCandidatesSchema)
      .get(async ({ ctx, input, c }) => {
        const { postId, query, excludeSelf } = input
        const userId = ctx.session.user.id

        // Get the current post to find its workspace
        const [currentPost] = await ctx.db
          .select()
          .from(post)
          .where(eq(post.id, postId))
          .limit(1)

        if (!currentPost) {
          throw new HTTPException(404, { message: "Post not found" })
        }

        const [currentBoard] = await ctx.db
          .select({ workspaceId: board.workspaceId })
          .from(board)
          .where(eq(board.id, currentPost.boardId))
          .limit(1)

        if (!currentBoard) {
          throw new HTTPException(404, { message: "Board not found" })
        }

        const [ws] = await ctx.db
          .select({ ownerId: workspace.ownerId })
          .from(workspace)
          .where(eq(workspace.id, currentBoard.workspaceId))
          .limit(1)
        if (!ws) {
          throw new HTTPException(404, { message: "Workspace not found" })
        }

        let allowed = ws.ownerId === userId
        if (!allowed) {
          const [member] = await ctx.db
            .select({ role: workspaceMember.role })
            .from(workspaceMember)
            .where(
              and(
                eq(workspaceMember.workspaceId, currentBoard.workspaceId),
                eq(workspaceMember.userId, userId),
                eq(workspaceMember.isActive, true)
              )
            )
            .limit(1)
          if (member) {
            const perms = mapPermissions(member.role)
            if (perms.canModerateAllBoards) {
              allowed = true
            }
          }
        }
        if (!allowed) {
          throw new HTTPException(403, { message: "Forbidden" })
        }

        let searchCondition = sql`true`

        if (query && query.trim().length > 0) {
          const searchTerm = `%${query}%`
          searchCondition = sql`(${post.title} ilike ${searchTerm} or ${post.content} ilike ${searchTerm})`
        } else {
          searchCondition = buildTitleSearchCondition(currentPost.title)
        }

        let candidates = await ctx.db
          .select({
            id: post.id,
            title: post.title,
            slug: post.slug,
            upvotes: post.upvotes,
            commentCount: post.commentCount,
            createdAt: post.createdAt,
            boardName: board.name,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .where(and(
            eq(board.workspaceId, currentBoard.workspaceId),
            eq(post.status, 'published'),
            excludeSelf ? sql`${post.id} != ${postId}` : sql`true`,
            searchCondition
          ))
          .orderBy(sql`${post.upvotes} desc`)
          .limit(10)

        return c.superjson({ candidates })
      }),
  })
}
