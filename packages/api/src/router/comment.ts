import { createCommentAtomically, deleteCommentAtomically } from "../post/comments";
import { requireImageReferenceAccess } from "../storage/delivery";
import { toggleCommentVote } from "../post/voting";
import { listCommentReactions, setCommentReaction } from "../post/reactions";
import { requireCommentAccess, requirePostAccess } from "../post/access";
import { eq, and, sql, desc, or, isNull } from "drizzle-orm";
import { j, privateProcedure, publicProcedure } from "../jstack";
import {
  comment,
  commentReaction,
  commentReport,
  commentMention,
  post,
  board,
  user,
  widgetUser,
  workspace,
  workspaceMember,
  activityLog,
  changelogEntry,
} from "@featul/db";
import { auth } from "@featul/auth";
import { createCommentMentionProcedures } from "./mentions";
import {
  createCommentInputSchema,
  updateCommentInputSchema,
  deleteCommentInputSchema,
  listCommentsInputSchema,
  voteCommentInputSchema,
  reactCommentInputSchema,
  reportCommentInputSchema,
  pinCommentInputSchema,
  setCommentVisibilityInputSchema,
  transcribeCommentAudioInputSchema,
} from "../validators/comment";
import { transcribeOpenRouterAudio } from "../services/openrouter";
import {
  applyRateLimitHeaders,
  limitCommentTranscribe,
} from "../services/ratelimiter";
import { getWorkspaceAccessPlan } from "../shared/access";
import { reserveVoiceTranscription } from "./comment/voice-quota";
import { HTTPException } from "hono/http-exception";
import { createHash } from "crypto";
import { enforceTrustedBrowserOrigin } from "../request/origin";
import { getRequestFingerprint } from "../request/fingerprint";
import { ACTIVITY_ACTIONS } from "../activity/actions";
import { deleteUnreferencedImageUrls } from "../storage/delete";
import { droppedImageUrls, listCommentImageUrls } from "../storage/images";
import { assertCommentAttachmentUrls } from "../storage/urls";
import {
  parseMentionsFromText,
  type MentionableUser,
} from "../shared/mentions";

async function getSessionUserId(rawHeaders: Headers): Promise<string | null> {
  try {
    const session = await auth.api.getSession({ headers: rawHeaders });
    return session?.user?.id || null;
  } catch {
    return null;
  }
}

async function hasInternalCommentAccess({
  userId,
  workspaceOwnerId,
  hasActiveMembership,
}: {
  userId: string | null;
  workspaceOwnerId: string;
  hasActiveMembership: (memberUserId: string) => Promise<boolean>;
}): Promise<boolean> {
  if (!userId) return false;
  if (userId === workspaceOwnerId) return true;
  return hasActiveMembership(userId);
}

type CommentMetadata = {
  attachments?: { name: string; url: string; type: string }[];
  mentions?: string[];
  editHistory?: { content: string; editedAt: string }[];
  fingerprint?: string;
  format?: "markdown";
};

async function loadMentionableUsers(
  db: any,
  workspaceId: string,
  ownerId: string,
): Promise<MentionableUser[]> {
  const members = await db
    .select({ userId: workspaceMember.userId, name: user.name })
    .from(workspaceMember)
    .innerJoin(user, eq(workspaceMember.userId, user.id))
    .where(
      and(
        eq(workspaceMember.workspaceId, workspaceId),
        eq(workspaceMember.isActive, true),
      ),
    );

  const people: MentionableUser[] = [];
  const seen = new Set<string>();

  for (const member of members) {
    const name = (member.name || "").trim();
    const userId = String(member.userId || "").trim();
    if (!name || !userId || seen.has(userId)) continue;
    seen.add(userId);
    people.push({ userId, name });
  }

  if (ownerId && !seen.has(ownerId)) {
    const [owner] = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(eq(user.id, ownerId))
      .limit(1);
    const ownerName = (owner?.name || "").trim();
    if (owner?.id && ownerName) {
      people.push({ userId: owner.id, name: ownerName });
    }
  }

  return people;
}

async function persistCommentMentions({
  db,
  commentId,
  content,
  mentionedBy,
  workspaceId,
  ownerId,
  existingMetadata,
  replaceExisting,
}: {
  db: any;
  commentId: string;
  content: string;
  mentionedBy: string;
  workspaceId: string;
  ownerId: string;
  existingMetadata?: CommentMetadata | null;
  replaceExisting?: boolean;
}): Promise<CommentMetadata> {
  const mentionable = await loadMentionableUsers(db, workspaceId, ownerId);
  const parsed = parseMentionsFromText(content, mentionable);

  if (replaceExisting) {
    await db.delete(commentMention).where(eq(commentMention.commentId, commentId));
  }

  if (parsed.length > 0) {
    await db.insert(commentMention).values(
      parsed.map((mention) => ({
        commentId,
        mentionedUserId: mention.userId,
        mentionedBy,
      })),
    );
  }

  const nextMeta: CommentMetadata = {
    ...(existingMetadata || {}),
    mentions: parsed.map((mention) => mention.name),
  };

  await db
    .update(comment)
    .set({ metadata: nextMeta })
    .where(eq(comment.id, commentId));

  return nextMeta;
}

/** Anonymous votes and reactions follow the board's anonymous-participation setting. */
async function requireAnonymousVoting(db: any, postId: string): Promise<void> {
  const [target] = await db
    .select({ allowAnonymous: board.allowAnonymous })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(eq(post.id, postId))
    .limit(1);
  if (!target?.allowAnonymous) {
    throw new HTTPException(401, { message: "Please sign in to vote on this board" });
  }
}

/** Not-found and not-visible must look identical to the reporter. */
async function requireReportableComment(db: any, commentId: string, userId: string) {
  try {
    return await requireCommentAccess(db, commentId, userId);
  } catch (error) {
    if (error instanceof HTTPException && error.status === 404) {
      throw new HTTPException(404, { message: "Comment not found" });
    }
    throw error;
  }
}

function getFingerprintFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as { fingerprint?: unknown }).fingerprint;
  return typeof value === "string" && value ? value : null;
}

export function createCommentRouter() {
  return j.router({
    // List all comments for a post (public)
    list: publicProcedure
      .input(listCommentsInputSchema)
      .get(async ({ ctx, input, c }) => {
        const { postId, fingerprint, surface } = input;
        c.header("Cache-Control", "private, no-store");
        const userId = await getSessionUserId(c.req.raw.headers);
        await requirePostAccess(ctx.db, postId, userId, { allowUnpublishedForMembers: true });
        const [targetPost] = await ctx.db
          .select({
            postId: post.id,
            boardId: board.id,
            boardIsPublic: board.isPublic,
            allowComments: board.allowComments,
            hideMemberIdentity: board.hidePublicMemberIdentity,
            workspaceId: workspace.id,
            workspaceOwnerId: workspace.ownerId,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(post.id, postId))
          .limit(1);

        if (!targetPost) {
          throw new HTTPException(404, { message: "Post not found" });
        }

        if (!targetPost.allowComments) {
          return c.superjson({ comments: [] });
        }

        const anonymousFingerprint = !userId
          ? getRequestFingerprint(c.req.raw, fingerprint)
          : null;
        const canViewInternal = await hasInternalCommentAccess({
          userId,
          workspaceOwnerId: targetPost.workspaceOwnerId,
          hasActiveMembership: async (memberUserId) => {
            const [membership] = await ctx.db
              .select({ userId: workspaceMember.userId })
              .from(workspaceMember)
              .where(
                and(
                  eq(workspaceMember.workspaceId, targetPost.workspaceId),
                  eq(workspaceMember.userId, memberUserId),
                  eq(workspaceMember.isActive, true),
                ),
              )
              .limit(1);
            return Boolean(membership?.userId);
          },
        });

        const includeInternal = surface === "workspace" && canViewInternal;

        if (!targetPost.boardIsPublic && !canViewInternal) {
          throw new HTTPException(403, {
            message: "Only workspace members can view comments on this board",
          });
        }

        // Fetch all comments with author info and role
        const comments = await ctx.db
          .select({
            id: comment.id,
            postId: comment.postId,
            parentId: comment.parentId,
            content: comment.content,
            authorId: comment.authorId,
            authorName: comment.authorName,
            isAnonymous: comment.isAnonymous,
            status: comment.status,
            upvotes: comment.upvotes,
            downvotes: comment.downvotes,
            replyCount: comment.replyCount,
            depth: comment.depth,
            isPinned: comment.isPinned,
            isInternal: comment.isInternal,
            isEdited: comment.isEdited,
            createdAt: comment.createdAt,
            updatedAt: comment.updatedAt,
            editedAt: comment.editedAt,
            metadata: comment.metadata,
            userName: sql<
              string | null
            >`coalesce(${widgetUser.name}, ${user.name})`,
            userImage: sql<
              string | null
            >`coalesce(${widgetUser.image}, ${user.image})`,
            memberRole: workspaceMember.role,
            workspaceOwnerId: workspace.ownerId,
            reportCount: sql<number>`(SELECT count(*) FROM ${commentReport} WHERE ${commentReport.commentId} = ${comment.id})`,
          })
          .from(comment)
          .leftJoin(user, eq(comment.authorId, user.id))
          .leftJoin(widgetUser, eq(comment.widgetUserId, widgetUser.id))
          .leftJoin(post, eq(comment.postId, post.id))
          .leftJoin(board, eq(post.boardId, board.id))
          .leftJoin(workspace, eq(board.workspaceId, workspace.id))
          .leftJoin(
            workspaceMember,
            and(
              eq(workspaceMember.workspaceId, workspace.id),
              eq(workspaceMember.userId, comment.authorId),
              eq(workspaceMember.isActive, true),
            ),
          )
          .where(
            includeInternal
              ? and(eq(comment.postId, postId), eq(comment.status, "published"))
              : and(
                  eq(comment.postId, postId),
                  eq(comment.status, "published"),
                  eq(comment.isInternal, false),
                ),
          )
          .orderBy(desc(comment.isPinned), desc(comment.createdAt));

        // Get user's votes if authenticated
        let userVotes = new Map<string, "upvote" | "downvote">();
        if (userId) {
          const votes = await ctx.db
            .select({
              commentId: commentReaction.commentId,
              type: commentReaction.type,
            })
            .from(commentReaction)
            .where(eq(commentReaction.userId, userId));
          votes.forEach((v: { commentId: string; type: string }) =>
            userVotes.set(v.commentId, v.type as "upvote" | "downvote"),
          );
        }
        if (!userId && anonymousFingerprint) {
          const anonymousVotes = await ctx.db
            .select({
              commentId: commentReaction.commentId,
              type: commentReaction.type,
            })
            .from(commentReaction)
            .where(
              and(
                isNull(commentReaction.userId),
                eq(commentReaction.fingerprint, anonymousFingerprint),
              ),
            );

          anonymousVotes.forEach((v: { commentId: string; type: string }) =>
            userVotes.set(v.commentId, v.type as "upvote" | "downvote"),
          );
        }
        const emojiReactions = await listCommentReactions(ctx.db, comments.map((row: { id: string }) => row.id), {
          userId, fingerprint: anonymousFingerprint,
        });
        const toAvatar = (seed?: string | null) =>
          `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(
            (seed || "anonymous").trim() || "anonymous",
          )}`;
        // Mirror post activity: outsiders never receive team identities when hidden.
        const maskTeamAuthors = Boolean(targetPost.hideMemberIdentity) && !canViewInternal;
        const formattedComments = comments.map(
          (row: (typeof comments)[number]) => {
            const { userName, userImage, memberRole, workspaceOwnerId, ...publicRow } = row;
            const isOwner = Boolean(row.authorId) && workspaceOwnerId === row.authorId;
            const shared = {
              metadata: {
                attachments: row.metadata?.attachments,
                mentions: row.metadata?.mentions,
                ...(row.metadata?.format === "markdown" ? { format: "markdown" as const } : {}),
              },
              userVote: userVotes.get(row.id) || null,
              reactions: emojiReactions.get(row.id) || [],
              reportCount: canViewInternal && row.reportCount ? Number(row.reportCount) : 0,
            };
            if (maskTeamAuthors && (isOwner || memberRole)) {
              return {
                ...publicRow,
                ...shared,
                authorId: null,
                authorName: "Member",
                authorImage: null,
                role: null,
                isOwner: false,
              };
            }
            let avatarSeed = row.authorName || row.authorId;
            const fingerprintFromMetadata = getFingerprintFromMetadata(
              row.metadata,
            );
            if (row.isAnonymous && fingerprintFromMetadata) {
              avatarSeed = createHash("sha256")
                .update(fingerprintFromMetadata)
                .digest("hex");
            }

            return {
              ...publicRow,
              ...shared,
              authorImage: userImage || toAvatar(avatarSeed),
              authorName: userName || row.authorName || "Anonymous",
              role: isOwner ? null : memberRole || null, // null means owner (handled separately)
              isOwner,
            };
          },
        );

        return c.superjson({ comments: formattedComments });
      }),

    // Create a new comment
    create: publicProcedure
      .input(createCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw);
        const { postId, content, parentId, metadata, fingerprint, isInternal } =
          input;

        const userId = await getSessionUserId(c.req.raw.headers);
        await requirePostAccess(ctx.db, postId, userId, { allowUnpublishedForMembers: true });

        const [targetPost] = await ctx.db
          .select({
            postId: post.id,
            postTitle: post.title,
            roadmapStatus: post.roadmapStatus,
            isLocked: post.isLocked,
            boardId: board.id,
            boardIsPublic: board.isPublic,
            allowComments: board.allowComments,
            allowAnonymous: board.allowAnonymous,
            workspaceId: workspace.id,
            workspaceOwnerId: workspace.ownerId,
            workspaceSlug: workspace.slug,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(post.id, postId))
          .limit(1);

        if (!targetPost) {
          throw new HTTPException(404, { message: "Post not found" });
        }

        if (!targetPost.allowComments) {
          throw new HTTPException(403, {
            message: "Comments are currently disabled on this board",
          });
        }

        if (targetPost.isLocked) {
          throw new HTTPException(403, { message: "This post is locked" });
        }

        const canUseInternal = await hasInternalCommentAccess({
          userId,
          workspaceOwnerId: targetPost.workspaceOwnerId,
          hasActiveMembership: async (memberUserId) => {
            const [membership] = await ctx.db
              .select({ userId: workspaceMember.userId })
              .from(workspaceMember)
              .where(
                and(
                  eq(workspaceMember.workspaceId, targetPost.workspaceId),
                  eq(workspaceMember.userId, memberUserId),
                  eq(workspaceMember.isActive, true),
                ),
              )
              .limit(1);
            return Boolean(membership?.userId);
          },
        });

        if (!targetPost.boardIsPublic) {
          if (!userId) {
            throw new HTTPException(401, {
              message: "Please sign in to comment in this workspace",
            });
          }
          if (!canUseInternal) {
            throw new HTTPException(403, {
              message: "Only workspace members can comment in this board",
            });
          }
        } else if (!userId) {
          if (!targetPost.allowAnonymous) {
            throw new HTTPException(401, {
              message: "Please sign in to comment on this board",
            });
          }
        }

        const anonymousFingerprint = !userId
          ? getRequestFingerprint(c.req.raw, fingerprint)
          : undefined;

        assertCommentAttachmentUrls(
          metadata?.attachments,
          targetPost.workspaceSlug,
        );

        await requireImageReferenceAccess(ctx.db, (metadata?.attachments || []).map(a => a.url), userId);

        let resolvedIsInternal = Boolean(isInternal);

        // Get user info if authenticated
        let authorName: string | null = null;
        let authorEmail: string | null = null;

        if (userId) {
          const [author] = await ctx.db
            .select({ name: user.name, email: user.email })
            .from(user)
            .where(eq(user.id, userId))
            .limit(1);

          authorName = author?.name || null;
          authorEmail = author?.email || null;
        } else {
          authorName = "Anonymous";
        }

        let depth = 0;
        if (parentId) {
          // Verify parent comment exists and get depth
          const [parentComment] = await ctx.db
            .select({
              id: comment.id,
              depth: comment.depth,
              postId: comment.postId,
              isInternal: comment.isInternal,
            })
            .from(comment)
            .where(eq(comment.id, parentId))
            .limit(1);

          if (!parentComment) {
            throw new HTTPException(404, {
              message: "Parent comment not found",
            });
          }

          if (parentComment.postId !== postId) {
            throw new HTTPException(400, {
              message: "Parent comment belongs to different post",
            });
          }

          depth = (parentComment.depth || 0) + 1;
          resolvedIsInternal =
            resolvedIsInternal || Boolean(parentComment.isInternal);
        }

        if (resolvedIsInternal && !canUseInternal) {
          throw new HTTPException(403, {
            message: "Only workspace members can create internal comments",
          });
        }

        if (parentId) {
          await requireCommentAccess(ctx.db, parentId, userId, { allowUnpublishedForMembers: true });
        }

        // Mentions are derived server-side below; clients only supply attachments.
        // Rich text is a team tool: only members may store markdown comments.
        const isMarkdown = metadata?.format === "markdown" && canUseInternal;
        const commentMetadata = {
          ...(metadata?.attachments ? { attachments: metadata.attachments } : {}),
          ...(isMarkdown ? { format: "markdown" as const } : {}),
          ...(anonymousFingerprint ? { fingerprint: anonymousFingerprint } : {}),
        };

        const { comment: newComment } = await createCommentAtomically(ctx.db, {
          values: {
            postId, parentId: parentId || null, content, authorId: userId,
            authorName, authorEmail, depth, status: "published",
            isInternal: resolvedIsInternal,
            metadata: Object.keys(commentMetadata).length > 0 ? commentMetadata : null,
            isAnonymous: !userId,
          },
          reaction: { userId: userId || null, fingerprint: userId ? null : anonymousFingerprint || null },
          activity: {
            workspaceId: targetPost.workspaceId, userId,
            action: ACTIVITY_ACTIONS.COMMENT_CREATED, actionType: "create", entity: "comment",
            title: targetPost.postTitle,
            metadata: { postId, postTitle: targetPost.postTitle, roadmapStatus: targetPost.roadmapStatus,
              parentId: parentId || null, isAnonymous: !userId, isInternal: resolvedIsInternal },
          },
        });

        // Parse typed or inserted @mentions against workspace members only
        try {
          if (userId && content.includes("@")) {
            await persistCommentMentions({
              db: ctx.db,
              commentId: newComment.id,
              content,
              mentionedBy: userId,
              workspaceId: targetPost.workspaceId,
              ownerId: targetPost.workspaceOwnerId,
              existingMetadata: (newComment.metadata as CommentMetadata | null) || undefined,
            });
          }
        } catch {}

        return c.superjson({
          comment: {
            ...newComment,
            createdAt: newComment.createdAt.toISOString(),
            updatedAt: newComment.updatedAt.toISOString(),
            editedAt: newComment.editedAt?.toISOString() || null,
            hasVoted: true,
          },
        });
      }),

    // Update a comment
    // Voice typing: turns a short recording into text for the comment box.
    transcribe: privateProcedure
      .input(transcribeCommentAudioInputSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw);
        const userId = String(ctx.session.user.id || "");
        const target = await requirePostAccess(ctx.db, input.postId, userId, {
          allowUnpublishedForMembers: true,
        });
        if (!target.member) {
          throw new HTTPException(403, {
            message: "Voice typing is only available to workspace members",
          });
        }
        if (!target.allowComments || target.isLocked) {
          throw new HTTPException(403, {
            message: "Comments are closed on this post",
          });
        }
        applyRateLimitHeaders(
          c,
          await limitCommentTranscribe(userId),
          "Too many voice requests. Please try again shortly.",
        );

        const refund = await reserveVoiceTranscription(
          target.workspaceId,
          await getWorkspaceAccessPlan(target.workspaceId),
        );
        let text: string;
        try {
          text = await transcribeOpenRouterAudio(input.audio, input.format);
        } catch (error) {
          await refund();
          throw error;
        }
        return c.superjson({ text });
      }),

    update: privateProcedure
      .input(updateCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        const { commentId, content, format } = input;
        const userId = ctx.session.user.id;

        const access = await requireCommentAccess(ctx.db, commentId, userId, { allowUnpublishedForMembers: true });
        if (access.isLocked) throw new HTTPException(403, { message: "This post is locked" });
        if (format === "markdown" && !access.member) {
          throw new HTTPException(403, { message: "Rich text comments are for workspace members" });
        }

        // Check if comment exists and user is author
        const [existingComment] = await ctx.db
          .select()
          .from(comment)
          .where(eq(comment.id, commentId))
          .limit(1);

        if (!existingComment) {
          throw new HTTPException(404, { message: "Comment not found" });
        }

        if (existingComment.authorId !== userId) {
          throw new HTTPException(403, {
            message: "You can only edit your own comments",
          });
        }

        // Update comment. `format` switches between the rich text editor and plain text;
        // leaving it out keeps whatever the comment was written in.
        const existingMeta = (existingComment.metadata as CommentMetadata | null) || null;
        let formatMeta = existingMeta;
        if (format) {
          const { format: _previous, ...rest } = existingMeta || {};
          const next: CommentMetadata = format === "markdown" ? { ...rest, format: "markdown" } : rest;
          formatMeta = Object.keys(next).length > 0 ? next : null;
        }
        const [updatedComment] = await ctx.db
          .update(comment)
          .set({
            content,
            isEdited: true,
            editedAt: new Date(),
            ...(format ? { metadata: formatMeta } : {}),
          })
          .where(eq(comment.id, commentId))
          .returning();

        await deleteUnreferencedImageUrls(
          ctx.db,
          droppedImageUrls(
            listCommentImageUrls(existingComment.metadata),
            listCommentImageUrls(updatedComment?.metadata),
          ),
        );

        const [postInfo] = await ctx.db
          .select({
            workspaceId: workspace.id,
            workspaceOwnerId: workspace.ownerId,
            postTitle: post.title,
            roadmapStatus: post.roadmapStatus,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(post.id, existingComment.postId))
          .limit(1);

        let nextMetadata = updatedComment?.metadata;
        if (postInfo) {
          try {
            nextMetadata = await persistCommentMentions({
              db: ctx.db,
              commentId,
              content,
              mentionedBy: userId,
              workspaceId: postInfo.workspaceId,
              ownerId: postInfo.workspaceOwnerId,
              existingMetadata:
                (updatedComment?.metadata as CommentMetadata | null) || undefined,
              replaceExisting: true,
            });
          } catch {}

          await ctx.db.insert(activityLog).values({
            workspaceId: postInfo.workspaceId,
            userId,
            action: ACTIVITY_ACTIONS.COMMENT_UPDATED,
            actionType: "update",
            entity: "comment",
            entityId: String(commentId),
            title: postInfo.postTitle,
            metadata: {
              postId: existingComment.postId,
              postTitle: postInfo.postTitle,
              roadmapStatus: postInfo.roadmapStatus,
            },
          });
        }

        return c.superjson({
          comment: { ...updatedComment, metadata: nextMetadata },
        });
      }),

    // Set comment visibility (internal/external)
    setVisibility: privateProcedure
      .input(setCommentVisibilityInputSchema)
      .post(async ({ ctx, input, c }) => {
        const { commentId, isInternal } = input;
        const userId = ctx.session.user.id;

        const [target] = await ctx.db
          .select({
            id: comment.id,
            postId: post.id,
            parentId: comment.parentId,
            authorId: comment.authorId,
            currentIsInternal: comment.isInternal,
            postTitle: post.title,
            roadmapStatus: post.roadmapStatus,
            workspaceOwnerId: workspace.ownerId,
            workspaceId: workspace.id,
          })
          .from(comment)
          .innerJoin(post, eq(comment.postId, post.id))
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(comment.id, commentId))
          .limit(1);

        if (!target) {
          throw new HTTPException(404, { message: "Comment not found" });
        }

        const isAuthor = target.authorId === userId;
        const isWorkspaceOwner = target.workspaceOwnerId === userId;

        if (!isAuthor && !isWorkspaceOwner) {
          throw new HTTPException(403, {
            message: "You can only update visibility for your own comments",
          });
        }

        const [membership] = await ctx.db
          .select({ userId: workspaceMember.userId })
          .from(workspaceMember)
          .where(
            and(
              eq(workspaceMember.workspaceId, target.workspaceId),
              eq(workspaceMember.userId, userId),
              eq(workspaceMember.isActive, true),
            ),
          )
          .limit(1);

        if (!isWorkspaceOwner && !membership?.userId) {
          throw new HTTPException(403, {
            message:
              "Only active workspace members can update comment visibility",
          });
        }

        if (!isInternal && target.parentId) {
          const [parent] = await ctx.db
            .select({ isInternal: comment.isInternal })
            .from(comment)
            .where(eq(comment.id, target.parentId))
            .limit(1);

          if (parent?.isInternal) {
            throw new HTTPException(400, {
              message: "Replies to internal comments must remain internal",
            });
          }
        }

        if (!isInternal) {
          const [childInternalCount] = await ctx.db
            .select({ count: sql<number>`count(*)` })
            .from(comment)
            .where(
              and(
                eq(comment.parentId, commentId),
                eq(comment.status, "published"),
                eq(comment.isInternal, true),
              ),
            );

          if (Number(childInternalCount?.count || 0) > 0) {
            throw new HTTPException(400, {
              message:
                "Convert internal replies before making this comment external",
            });
          }
        }

        if (Boolean(target.currentIsInternal) === Boolean(isInternal)) {
          return c.superjson({
            id: target.id,
            isInternal: Boolean(target.currentIsInternal),
          });
        }

        const [updated] = await ctx.db
          .update(comment)
          .set({
            isInternal,
            moderatedBy: userId,
            moderatedAt: new Date(),
          })
          .where(eq(comment.id, commentId))
          .returning({ id: comment.id, isInternal: comment.isInternal });

        await ctx.db.insert(activityLog).values({
          workspaceId: target.workspaceId,
          userId,
          action: isInternal
            ? ACTIVITY_ACTIONS.COMMENT_MARKED_INTERNAL
            : ACTIVITY_ACTIONS.COMMENT_MARKED_EXTERNAL,
          actionType: "update",
          entity: "comment",
          entityId: String(commentId),
          title: target.postTitle,
          metadata: {
            postId: target.postId,
            postTitle: target.postTitle,
            roadmapStatus: target.roadmapStatus,
            isInternal,
          },
        });

        return c.superjson({
          id: updated?.id,
          isInternal: Boolean(updated?.isInternal),
        });
      }),

    // Delete a comment
    delete: privateProcedure
      .input(deleteCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        const { commentId } = input;
        const userId = ctx.session.user.id;
        await requireCommentAccess(ctx.db, commentId, userId, { allowUnpublishedForMembers: true });

        const [existingComment] = await ctx.db
          .select({
            id: comment.id,
            authorId: comment.authorId,
            postId: comment.postId,
            parentId: comment.parentId,
            metadata: comment.metadata,
          })
          .from(comment)
          .where(eq(comment.id, commentId))
          .limit(1);

        if (!existingComment) {
          throw new HTTPException(404, { message: "Comment not found" });
        }

        const [postInfo] = await ctx.db
          .select({
            postId: post.id,
            workspaceId: workspace.id,
            ownerId: workspace.ownerId,
            postTitle: post.title,
            roadmapStatus: post.roadmapStatus,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(post.id, existingComment.postId))
          .limit(1);

        if (!postInfo) {
          throw new HTTPException(404, { message: "Post not found" });
        }

        const isAuthor = existingComment.authorId === userId;

        let isWorkspaceOwner = false;
        if (!isAuthor) {
          isWorkspaceOwner = postInfo.ownerId === userId;
        }

        if (!isAuthor && !isWorkspaceOwner) {
          throw new HTTPException(403, {
            message:
              "You can only delete your own comments or be the workspace owner",
          });
        }

        const deleted = await deleteCommentAtomically(ctx.db, {
          commentId, postId: existingComment.postId, parentId: existingComment.parentId,
          activity: {
            workspaceId: postInfo.workspaceId, userId,
            action: ACTIVITY_ACTIONS.COMMENT_DELETED, actionType: "delete",
            entity: "comment", title: postInfo.postTitle,
            metadata: {
              postId: existingComment.postId, postTitle: postInfo.postTitle,
              roadmapStatus: postInfo.roadmapStatus,
            },
          },
        });
        if (!deleted) throw new HTTPException(404, { message: "Comment not found" });
        // Object cleanup cannot roll back content; the daily GC retries leftovers.
        await deleteUnreferencedImageUrls(ctx.db, listCommentImageUrls(existingComment.metadata));

        return c.superjson({ success: true });
      }),

    // Vote on a comment
    vote: publicProcedure
      .input(voteCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw);
        const { commentId, voteType, fingerprint } = input;

        const userId = await getSessionUserId(c.req.raw.headers);
        const anonymousFingerprint = !userId
          ? getRequestFingerprint(c.req.raw, fingerprint)
          : null;

        const access = await requireCommentAccess(ctx.db, commentId, userId);
        if (!userId) await requireAnonymousVoting(ctx.db, access.postId);
        return c.superjson(await toggleCommentVote(ctx.db, commentId, voteType, { userId, fingerprint: anonymousFingerprint }, {
          workspaceId: access.workspaceId, title: access.title,
          metadata: { postId: access.postId, roadmapStatus: access.roadmapStatus, voteType },
        }));
      }),

    react: publicProcedure
      .input(reactCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        enforceTrustedBrowserOrigin(c.req.raw);
        const userId = await getSessionUserId(c.req.raw.headers);
        if (!userId) {
          const access = await requireCommentAccess(ctx.db, input.commentId, null);
          await requireAnonymousVoting(ctx.db, access.postId);
        }
        return c.superjson(await setCommentReaction(ctx.db, input, {
          userId,
          fingerprint: userId ? null : getRequestFingerprint(c.req.raw),
        }));
      }),

    // Report a comment
    report: privateProcedure
      .input(reportCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        const { commentId, reason, description } = input;
        const userId = ctx.session.user.id;

        const access = await requireReportableComment(ctx.db, commentId, userId);

        const [postInfo] = await ctx.db
          .select({ postSlug: post.slug })
          .from(post)
          .where(eq(post.id, access.postId))
          .limit(1);

        // One report per reporter: repeats succeed silently without re-notifying.
        const [created] = await ctx.db
          .insert(commentReport)
          .values({
            commentId,
            reportedBy: userId,
            reason,
            description: description || null,
            status: "pending",
          })
          .onConflictDoNothing()
          .returning({ id: commentReport.id });

        if (!created) {
          return c.superjson({ success: true });
        }

        // Count total reports
        const [{ count }] = await ctx.db
          .select({ count: sql<number>`count(*)` })
          .from(commentReport)
          .where(eq(commentReport.commentId, commentId));

        const reportCount = Number(count);

        await ctx.db.insert(activityLog).values({
          workspaceId: access.workspaceId,
          userId,
          action: ACTIVITY_ACTIONS.COMMENT_REPORTED,
          actionType: "create",
          entity: "comment",
          entityId: String(commentId),
          title: access.title,
          metadata: {
            postId: access.postId,
            postTitle: access.title,
            roadmapStatus: access.roadmapStatus,
            reason,
            hasDescription: Boolean(description),
            reportCount,
          },
        });

        // Send Email to Workspace Owner
        const [ws] = await ctx.db
          .select({
            name: workspace.name,
            slug: workspace.slug,
            ownerId: workspace.ownerId,
          })
          .from(workspace)
          .where(eq(workspace.id, access.workspaceId))
          .limit(1);

        if (ws) {
          const [owner] = await ctx.db
            .select({ email: user.email })
            .from(user)
            .where(eq(user.id, ws.ownerId))
            .limit(1);

          if (owner && owner.email) {
            const { sendReportEmail } = await import("@featul/auth");
            await sendReportEmail(owner.email, {
              workspaceName: ws.name,
              itemName: `Comment on ${access.title}`,
              itemUrl: `https://${ws.slug}.featul.com/board/p/${postInfo?.postSlug ?? ""}`,
              itemType: "comment",
              reason,
              description,
              reportCount,
            });
          }
        }

        return c.superjson({ success: true });
      }),

    // Pin or unpin a comment (workspace owner only)
    pin: privateProcedure
      .input(pinCommentInputSchema)
      .post(async ({ ctx, input, c }) => {
        const { commentId, isPinned } = input;
        const userId = ctx.session.user.id;

        const [target] = await ctx.db
          .select({
            id: comment.id,
            postId: post.id,
            postTitle: post.title,
            roadmapStatus: post.roadmapStatus,
            workspaceOwnerId: workspace.ownerId,
            workspaceId: workspace.id,
          })
          .from(comment)
          .innerJoin(post, eq(comment.postId, post.id))
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(eq(comment.id, commentId))
          .limit(1);

        if (!target) {
          throw new HTTPException(404, { message: "Comment not found" });
        }

        // Check owner rights
        const isWorkspaceOwner = target.workspaceOwnerId === userId;
        if (!isWorkspaceOwner) {
          throw new HTTPException(403, {
            message: "Only the workspace owner can pin comments",
          });
        }

        const [updated] = await ctx.db
          .update(comment)
          .set({
            isPinned,
            moderatedBy: userId,
            moderatedAt: new Date(),
          })
          .where(eq(comment.id, commentId))
          .returning({ id: comment.id, isPinned: comment.isPinned });

        await ctx.db.insert(activityLog).values({
          workspaceId: target.workspaceId,
          userId,
          action: isPinned
            ? ACTIVITY_ACTIONS.COMMENT_PINNED
            : ACTIVITY_ACTIONS.COMMENT_UNPINNED,
          actionType: "update",
          entity: "comment",
          entityId: String(commentId),
          title: target.postTitle,
          metadata: {
            postId: target.postId,
            postTitle: target.postTitle,
            roadmapStatus: target.roadmapStatus,
            isPinned,
          },
        });

        return c.superjson({
          id: updated?.id,
          isPinned: updated?.isPinned || false,
        });
      }),
    ...createCommentMentionProcedures(),
  });
}
