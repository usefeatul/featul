import { and, eq, desc, sql, getTableColumns, inArray } from "drizzle-orm";
import { z } from "zod";
import { j, publicProcedure, privateProcedure } from "../jstack";
import {
  workspace,
  board,
  workspaceMember,
  changelogEntry,
  changelogMention,
  changelogSubscription,
  activityLog,
  user,
} from "@featul/db";
import { HTTPException } from "hono/http-exception";
import { getPlanLimits, assertWithinLimit } from "../shared/plan";
import { toSlug, toUrlSlug } from "../shared/slug";
import {
  getWorkspaceAccessPlan,
  requireActiveWorkspaceMemberBySlug,
  requireBoardManagerBySlug,
} from "../shared/access";
import {
  assertOptionalWorkspaceAssetUrl,
  WORKSPACE_CHANGELOG_FOLDERS,
} from "../storage/urls";
import { createChangelogAutomationProcedures } from "./automation";
import { createChangelogHistoryProcedures } from "../changelog/history";
import {
  getChangelogTags,
  findTagsByIds,
  createTagsMap,
  type ChangelogTag,
} from "../changelog/types";
import {
  bySlugSchema,
  createEntrySchema,
  updateEntrySchema,
} from "../validators/changelog";
import { getRelatedPosts } from "../changelog/related";
import {
  getEntryAuthorIds,
  loadEntryAuthors,
  pickAuthors,
  type EntryAuthor,
} from "../changelog/authors";
import { ACTIVITY_ACTIONS } from "../activity/actions";
import { notifyChangelogSubscribers } from "../changelog/notify";

function extractMentionedUserIdsFromContent(content: unknown): string[] {
  const ids = new Set<string>();

  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") {
      return;
    }

    const record = node as Record<string, unknown>;
    if (record.type === "mention") {
      const attrs =
        record.attrs && typeof record.attrs === "object"
          ? (record.attrs as Record<string, unknown>)
          : null;
      const id = attrs?.id;
      if (typeof id === "string" && id.trim()) {
        ids.add(id.trim());
      }
    }

    const children = record.content;
    if (Array.isArray(children)) {
      for (const child of children) {
        visit(child);
      }
    }
  };

  visit(content);
  return Array.from(ids);
}

async function resolveValidMentionUserIds(params: {
  ctx: any;
  workspaceId: string;
  ownerId: string;
  mentionUserIds: string[];
}): Promise<string[]> {
  const { ctx, workspaceId, ownerId, mentionUserIds } = params;

  if (mentionUserIds.length === 0) {
    return [];
  }

  const uniqueMentionUserIds = Array.from(new Set(mentionUserIds));
  const activeMembers: Array<{ userId: string }> = await ctx.db
    .select({ userId: workspaceMember.userId })
    .from(workspaceMember)
    .where(
      and(
        eq(workspaceMember.workspaceId, workspaceId),
        eq(workspaceMember.isActive, true),
        inArray(workspaceMember.userId, uniqueMentionUserIds),
      ),
    );

  const validMentionUserIds = new Set(
    activeMembers.map((member: { userId: string }) => member.userId),
  );

  // Owners can exist outside workspaceMember, but they are still valid mentions.
  if (uniqueMentionUserIds.includes(ownerId)) {
    validMentionUserIds.add(ownerId);
  }

  return Array.from(validMentionUserIds);
}

/** Rejects author lists that include anyone outside the workspace. */
async function assertWorkspaceAuthors(
  ctx: any,
  ws: { id: string; ownerId: string },
  authorIds: string[],
) {
  const valid = await resolveValidMentionUserIds({
    ctx,
    workspaceId: ws.id,
    ownerId: ws.ownerId,
    mentionUserIds: authorIds,
  });
  if (valid.length !== authorIds.length) {
    throw new HTTPException(400, {
      message: "Authors must be members of this workspace",
    });
  }
}

/** Public author fields: every credited author, plus the first as `author` for older readers. */
function withAuthors(
  entry: { authorName: string | null; authorImage: string | null },
  authors: EntryAuthor[],
) {
  return {
    authorIds: undefined,
    author: authors[0] ?? {
      name: entry.authorName,
      image: entry.authorImage,
      role: null,
      isOwner: false,
    },
    authors,
  };
}

/** Workspace behind a public changelog, or 404 when the changelog is hidden. */
async function requirePublicChangelogWorkspace(ctx: any, slug: string) {
  const [ws] = await ctx.db
    .select({ id: workspace.id, name: workspace.name })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1);
  if (!ws) throw new HTTPException(404, { message: "Workspace not found" });
  const [b] = await ctx.db
    .select({ isVisible: board.isVisible, isPublic: board.isPublic })
    .from(board)
    .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "changelog")))
    .limit(1);
  if (!b?.isVisible || !b?.isPublic) {
    throw new HTTPException(404, { message: "Changelog not found" });
  }
  return ws as { id: string; name: string };
}

export function createChangelogRouter() {
  return j.router({
    visible: publicProcedure
      .input(bySlugSchema)
      .get(async ({ ctx, input, c }) => {
        const [ws] = await ctx.db
          .select({ id: workspace.id })
          .from(workspace)
          .where(eq(workspace.slug, input.slug))
          .limit(1);
        if (!ws) return c.superjson({ visible: false });
        const [b] = await ctx.db
          .select({
            id: board.id,
            isVisible: board.isVisible,
            isPublic: board.isPublic,
          })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        const v = Boolean(b?.isVisible) && Boolean(b?.isPublic);
        c.header(
          "Cache-Control",
          "public, max-age=30, stale-while-revalidate=120",
        );
        return c.superjson({ visible: v });
      }),

    subscriptionStatus: privateProcedure
      .input(bySlugSchema)
      .get(async ({ ctx, input, c }) => {
        const ws = await requirePublicChangelogWorkspace(ctx, input.slug);
        const [row] = await ctx.db
          .select({ id: changelogSubscription.id })
          .from(changelogSubscription)
          .where(
            and(
              eq(changelogSubscription.workspaceId, ws.id),
              eq(changelogSubscription.userId, ctx.session.user.id),
            ),
          )
          .limit(1);
        return c.superjson({ subscribed: Boolean(row) });
      }),

    subscribe: privateProcedure
      .input(bySlugSchema)
      .post(async ({ ctx, input, c }) => {
        const ws = await requirePublicChangelogWorkspace(ctx, input.slug);
        await ctx.db
          .insert(changelogSubscription)
          .values({ workspaceId: ws.id, userId: ctx.session.user.id })
          .onConflictDoNothing({
            target: [changelogSubscription.workspaceId, changelogSubscription.userId],
          });
        return c.superjson({ subscribed: true });
      }),

    unsubscribe: privateProcedure
      .input(bySlugSchema)
      .post(async ({ ctx, input, c }) => {
        const ws = await requirePublicChangelogWorkspace(ctx, input.slug);
        await ctx.db
          .delete(changelogSubscription)
          .where(
            and(
              eq(changelogSubscription.workspaceId, ws.id),
              eq(changelogSubscription.userId, ctx.session.user.id),
            ),
          );
        return c.superjson({ subscribed: false });
      }),

    /** Email footer link: opt out without signing in. Unknown tokens are a no-op. */
    unsubscribeByToken: publicProcedure
      .input(z.object({ token: z.string().min(10).max(64) }))
      .post(async ({ ctx, input, c }) => {
        const [row] = await ctx.db
          .delete(changelogSubscription)
          .where(eq(changelogSubscription.unsubscribeToken, input.token))
          .returning({ workspaceId: changelogSubscription.workspaceId });
        let workspaceName: string | null = null;
        if (row) {
          const [ws] = await ctx.db
            .select({ name: workspace.name })
            .from(workspace)
            .where(eq(workspace.id, row.workspaceId))
            .limit(1);
          workspaceName = ws?.name ?? null;
        }
        return c.superjson({ ok: true, workspaceName });
      }),

    settings: privateProcedure
      .input(bySlugSchema)
      .get(async ({ ctx, input, c }) => {
        const ws = await requireActiveWorkspaceMemberBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({
            id: board.id,
            isVisible: board.isVisible,
            changelogTags: board.changelogTags,
          })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);

        const tags = getChangelogTags(b?.changelogTags).map((t) => ({
          ...t,
          count: 0,
        }));
        return c.superjson({
          ok: true,
          isVisible: Boolean(b?.isVisible),
          tags,
        });
      }),

    toggleVisibility: privateProcedure
      .input(
        z.object({ slug: bySlugSchema.shape.slug, isVisible: z.boolean() }),
      )
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        await ctx.db
          .update(board)
          .set({ isVisible: input.isVisible, updatedAt: new Date() })
          .where(eq(board.id, b.id));
        return c.superjson({ ok: true, isVisible: input.isVisible });
      }),

    tagsList: privateProcedure
      .input(bySlugSchema)
      .get(async ({ ctx, input, c }) => {
        const ws = await requireActiveWorkspaceMemberBySlug(ctx, input.slug);
        const [b] = await ctx.db
          .select({ id: board.id, changelogTags: board.changelogTags })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        const rows = getChangelogTags(b?.changelogTags).map((t) => ({
          ...t,
          count: 0,
        }));
        return c.superjson({ tags: rows });
      }),

    tagsCreate: privateProcedure
      .input(
        z.object({
          slug: bySlugSchema.shape.slug,
          name: z.string().min(1).max(64),
          color: z.string().optional(),
        }),
      )
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);
        const [b] = await ctx.db
          .select({ id: board.id, changelogTags: board.changelogTags })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });
        const limits = getPlanLimits(await getWorkspaceAccessPlan(ws.id));
        const currentTags = getChangelogTags(b.changelogTags);
        const name = input.name.trim();
        const existingTag = currentTags.find(
          (tag) => tag.name.trim().toLowerCase() === name.toLowerCase(),
        );
        if (existingTag) {
          return c.superjson({ ok: true, tag: existingTag, created: false });
        }
        const maxTags = limits.maxChangelogTags;
        assertWithinLimit(
          currentTags.length,
          maxTags,
          (max) => `Changelog tags limit reached (${max})`,
        );
        const slug = toSlug(name);
        const id = globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const tag = { id, name, slug, color: input.color || null };
        const next = [...currentTags, tag];
        await ctx.db
          .update(board)
          .set({ changelogTags: next, updatedAt: new Date() })
          .where(eq(board.id, b.id));

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_TAG_CREATED,
          actionType: "create",
          entity: "changelog_tag",
          entityId: String(id),
          title: name,
          metadata: {
            slug,
            color: input.color || null,
          },
        });

        return c.superjson({ ok: true, tag, created: true });
      }),

    tagsDelete: privateProcedure
      .input(
        z.object({ slug: bySlugSchema.shape.slug, tagId: z.string().min(1) }),
      )
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);
        const [b] = await ctx.db
          .select({ id: board.id, changelogTags: board.changelogTags })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });
        const currentTags = getChangelogTags(b.changelogTags);
        const next = currentTags.filter(
          (t) => String(t.id) !== String(input.tagId),
        );
        await ctx.db
          .update(board)
          .set({ changelogTags: next, updatedAt: new Date() })
          .where(eq(board.id, b.id));

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_TAG_DELETED,
          actionType: "delete",
          entity: "changelog_tag",
          entityId: String(input.tagId),
          title: null,
          metadata: {},
        });
        return c.superjson({ ok: true });
      }),
    ...createChangelogAutomationProcedures(),
    ...createChangelogHistoryProcedures(),

    relatedPostsSearch: privateProcedure
      .input(z.object({ slug: bySlugSchema.shape.slug, search: z.string().max(200).optional(), ids: z.array(z.string().min(1)).max(20).optional() }))
      .get(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);
        return c.superjson({ posts: await getRelatedPosts(ctx.db, ws.id, { ...input, withVotes: true }) });
      }),

    // Entry CRUD operations
    entriesCreate: privateProcedure
      .input(createEntrySchema)
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const limits = getPlanLimits(await getWorkspaceAccessPlan(ws.id));
        const [countResult] = await ctx.db
          .select({ count: sql<number>`count(*)::int` })
          .from(changelogEntry)
          .where(eq(changelogEntry.boardId, b.id));
        const currentCount = countResult?.count || 0;
        assertWithinLimit(
          currentCount,
          limits.maxChangelogEntries,
          (max) => `Changelog entries limit reached (${max})`,
        );

        // Posts that were deleted or unpublished are dropped rather than failing the save.
        const relatedPostIds = (
          await getRelatedPosts(ctx.db, ws.id, { ids: input.relatedPostIds ?? [] })
        ).map((related) => related.id);
        const authorIds = input.authorIds ?? [ctx.session.user.id];
        await assertWorkspaceAuthors(ctx, ws, authorIds);
        const entrySlug = (toUrlSlug(input.title) || "update") + "-" + Date.now().toString(36);
        const isPublished = input.status === "published";
        // Publishing now wins over a schedule; a scheduled entry stays a draft.
        const scheduledAt = isPublished ? null : (input.scheduledAt ?? null);

        assertOptionalWorkspaceAssetUrl(
          input.coverImage,
          ws.slug,
          WORKSPACE_CHANGELOG_FOLDERS,
        );

        const [entry] = await ctx.db
          .insert(changelogEntry)
          .values({
            boardId: b.id,
            title: input.title.trim(),
            slug: entrySlug,
            content: input.content as Record<string, unknown>,
            summary: input.summary?.trim() || null,
            coverImage: input.coverImage || null,
            authorId: ctx.session.user.id,
            authorIds,
            status: input.status || "draft",
            tags: input.tags || [],
            relatedPostIds,
            publishedAt: isPublished ? new Date() : null,
            scheduledAt,
          })
          .returning();

        const mentionUserIds = extractMentionedUserIdsFromContent(
          input.content,
        );
        if (mentionUserIds.length > 0) {
          const validMentionUserIds = await resolveValidMentionUserIds({
            ctx,
            workspaceId: ws.id,
            ownerId: ws.ownerId,
            mentionUserIds,
          });

          if (validMentionUserIds.length > 0) {
            await ctx.db.insert(changelogMention).values(
              validMentionUserIds.map((mentionedUserId: string) => ({
                entryId: entry.id,
                mentionedUserId,
                mentionedBy: ctx.session.user.id,
              })),
            );
          }
        }

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_ENTRY_CREATED,
          actionType: "create",
          entity: "changelog_entry",
          entityId: String(entry.id),
          title: entry.title,
          metadata: {
            status: entry.status,
            tags: entry.tags,
            scheduledAt: entry.scheduledAt?.toISOString() ?? null,
          },
        });

        if (isPublished) await notifyChangelogSubscribers(ctx.db, entry.id);

        return c.superjson({ ok: true, entry });
      }),

    entriesUpdate: privateProcedure
      .input(updateEntrySchema)
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const [existing] = await ctx.db
          .select()
          .from(changelogEntry)
          .where(
            and(
              eq(changelogEntry.id, input.entryId),
              eq(changelogEntry.boardId, b.id),
            ),
          )
          .limit(1);
        if (!existing)
          throw new HTTPException(404, {
            message: "Changelog entry not found",
          });

        const updates: Partial<typeof changelogEntry.$inferInsert> = {};
        if (input.entrySlug !== undefined && input.entrySlug !== existing.slug) {
          const [taken] = await ctx.db
            .select({ id: changelogEntry.id })
            .from(changelogEntry)
            .where(
              and(
                eq(changelogEntry.boardId, b.id),
                eq(changelogEntry.slug, input.entrySlug),
              ),
            )
            .limit(1);
          if (taken)
            throw new HTTPException(409, {
              message: "Another entry already uses this URL",
            });
          updates.slug = input.entrySlug;
        }
        if (input.authorIds !== undefined) {
          await assertWorkspaceAuthors(ctx, ws, input.authorIds);
          updates.authorIds = input.authorIds;
        }
        if (input.title !== undefined) updates.title = input.title.trim();
        if (input.content !== undefined)
          updates.content = input.content as Record<string, unknown>;
        if (input.summary !== undefined)
          updates.summary = input.summary?.trim() || null;
        if (input.coverImage !== undefined) {
          assertOptionalWorkspaceAssetUrl(
            input.coverImage,
            ws.slug,
            WORKSPACE_CHANGELOG_FOLDERS,
          );
          updates.coverImage = input.coverImage || null;
        }
        if (input.tags !== undefined) updates.tags = input.tags;
        if (input.isPinned !== undefined) updates.isPinned = input.isPinned;
        if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured;
        if (input.relatedPostIds !== undefined) {
          // A linked post deleted or unpublished since it was added would otherwise block every
          // save of this entry, so unavailable posts are dropped instead.
          const posts = await getRelatedPosts(ctx.db, ws.id, { ids: input.relatedPostIds });
          updates.relatedPostIds = posts.map((related) => related.id);
        }
        const isFirstPublish =
          input.status === "published" && !existing.publishedAt;
        if (input.status !== undefined) {
          updates.status = input.status;
          if (input.status === "published" && !existing.publishedAt) {
            updates.publishedAt = new Date();
          }
        }
        // Publishing now wins over a schedule; a scheduled entry stays a draft.
        if (input.status === "published") {
          updates.scheduledAt = null;
        } else if (input.scheduledAt !== undefined) {
          updates.scheduledAt = input.scheduledAt;
          if (input.scheduledAt) updates.status = "draft";
        }

        const [entry] = await ctx.db
          .update(changelogEntry)
          .set(updates)
          .where(eq(changelogEntry.id, input.entryId))
          .returning();

        if (input.content !== undefined) {
          const mentionUserIds = extractMentionedUserIdsFromContent(
            input.content,
          );

          const validMentionUserIds = await resolveValidMentionUserIds({
            ctx,
            workspaceId: ws.id,
            ownerId: ws.ownerId,
            mentionUserIds,
          });

          const existingMentions: Array<{
            id: string;
            mentionedUserId: string;
          }> = await ctx.db
            .select({
              id: changelogMention.id,
              mentionedUserId: changelogMention.mentionedUserId,
            })
            .from(changelogMention)
            .where(eq(changelogMention.entryId, input.entryId));

          const existingByUserId = new Map(
            existingMentions.map(
              (mention: { id: string; mentionedUserId: string }) => [
                mention.mentionedUserId,
                mention,
              ],
            ),
          );
          const nextUserIdSet = new Set(validMentionUserIds);

          const mentionIdsToDelete = existingMentions
            .filter(
              (mention: { id: string; mentionedUserId: string }) =>
                !nextUserIdSet.has(mention.mentionedUserId),
            )
            .map(
              (mention: { id: string; mentionedUserId: string }) => mention.id,
            );

          if (mentionIdsToDelete.length > 0) {
            await ctx.db
              .delete(changelogMention)
              .where(inArray(changelogMention.id, mentionIdsToDelete));
          }

          const mentionUserIdsToAdd = validMentionUserIds.filter(
            (mentionedUserId: string) => !existingByUserId.has(mentionedUserId),
          );

          if (mentionUserIdsToAdd.length > 0) {
            await ctx.db.insert(changelogMention).values(
              mentionUserIdsToAdd.map((mentionedUserId) => ({
                entryId: input.entryId,
                mentionedUserId,
                mentionedBy: ctx.session.user.id,
              })),
            );
          }
        }

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_ENTRY_UPDATED,
          actionType: "update",
          entity: "changelog_entry",
          entityId: String(entry.id),
          title: entry.title,
          metadata: {
            status: entry.status,
            tags: entry.tags,
            scheduledAt: entry.scheduledAt?.toISOString() ?? null,
          },
        });

        if (isFirstPublish) await notifyChangelogSubscribers(ctx.db, entry.id);

        return c.superjson({ ok: true, entry });
      }),

    entriesGet: publicProcedure
      .input(
        z.object({
          slug: bySlugSchema.shape.slug,
          entrySlug: z.string().min(1),
        }),
      )
      .get(async ({ ctx, input, c }) => {
        const [ws] = await ctx.db
          .select({ id: workspace.id, ownerId: workspace.ownerId })
          .from(workspace)
          .where(eq(workspace.slug, input.slug))
          .limit(1);
        if (!ws) return c.superjson({ entry: null });

        const [b] = await ctx.db
          .select({
            id: board.id,
            isVisible: board.isVisible,
            isPublic: board.isPublic,
            changelogTags: board.changelogTags,
          })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b || !b.isVisible || !b.isPublic)
          return c.superjson({ entry: null });

        const [entry] = await ctx.db
          .select({
            ...getTableColumns(changelogEntry),
            authorName: user.name,
            authorImage: user.image,
          })
          .from(changelogEntry)
          .leftJoin(user, eq(changelogEntry.authorId, user.id))
          .where(
            and(
              eq(changelogEntry.boardId, b.id),
              eq(changelogEntry.slug, input.entrySlug),
              eq(changelogEntry.status, "published"),
            ),
          )
          .limit(1);

        if (!entry) return c.superjson({ entry: null });

        const authorIds = getEntryAuthorIds(entry);
        const authors = pickAuthors(
          authorIds,
          await loadEntryAuthors(ctx.db, ws, authorIds),
        );

        const relatedPosts = await getRelatedPosts(ctx.db, ws.id, {
          ids: entry.relatedPostIds,
          publicOnly: true,
          withVotes: true,
        });
        const allTags = getChangelogTags(b.changelogTags);
        const entryTags = findTagsByIds(allTags, entry.tags);

        c.header(
          "Cache-Control",
          "public, max-age=60, stale-while-revalidate=300",
        );
        return c.superjson({
          entry: {
            ...entry,
            relatedPostIds: undefined,
            relatedPosts,
            ...withAuthors(entry, authors),
            tags: entryTags,
          },
        });
      }),

    entriesGetForEdit: privateProcedure
      .input(
        z.object({ slug: bySlugSchema.shape.slug, entryId: z.string().min(1) }),
      )
      .get(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id, changelogTags: board.changelogTags })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const [entry] = await ctx.db
          .select()
          .from(changelogEntry)
          .where(
            and(
              eq(changelogEntry.id, input.entryId),
              eq(changelogEntry.boardId, b.id),
            ),
          )
          .limit(1);
        if (!entry)
          throw new HTTPException(404, {
            message: "Changelog entry not found",
          });

        return c.superjson({ entry, availableTags: b.changelogTags || [] });
      }),

    entriesDelete: privateProcedure
      .input(
        z.object({ slug: bySlugSchema.shape.slug, entryId: z.string().min(1) }),
      )
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const [existing] = await ctx.db
          .select({
            id: changelogEntry.id,
            title: changelogEntry.title,
            status: changelogEntry.status,
          })
          .from(changelogEntry)
          .where(
            and(
              eq(changelogEntry.id, input.entryId),
              eq(changelogEntry.boardId, b.id),
            ),
          )
          .limit(1);
        if (!existing)
          throw new HTTPException(404, {
            message: "Changelog entry not found",
          });

        await ctx.db
          .delete(changelogEntry)
          .where(eq(changelogEntry.id, input.entryId));

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_ENTRY_DELETED,
          actionType: "delete",
          entity: "changelog_entry",
          entityId: String(input.entryId),
          title: existing.title,
          metadata: {
            status: existing.status,
          },
        });

        return c.superjson({ ok: true });
      }),

    entriesPublish: privateProcedure
      .input(
        z.object({ slug: bySlugSchema.shape.slug, entryId: z.string().min(1) }),
      )
      .post(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const [existing] = await ctx.db
          .select()
          .from(changelogEntry)
          .where(
            and(
              eq(changelogEntry.id, input.entryId),
              eq(changelogEntry.boardId, b.id),
            ),
          )
          .limit(1);
        if (!existing)
          throw new HTTPException(404, {
            message: "Changelog entry not found",
          });

        const [entry] = await ctx.db
          .update(changelogEntry)
          .set({
            status: "published",
            publishedAt: existing.publishedAt || new Date(),
            scheduledAt: null,
          })
          .where(eq(changelogEntry.id, input.entryId))
          .returning();

        await ctx.db.insert(activityLog).values({
          workspaceId: ws.id,
          userId: ctx.session.user.id,
          action: ACTIVITY_ACTIONS.CHANGELOG_ENTRY_PUBLISHED,
          actionType: "update",
          entity: "changelog_entry",
          entityId: String(entry.id),
          title: entry.title,
          metadata: {
            status: entry.status,
          },
        });

        if (!existing.publishedAt) await notifyChangelogSubscribers(ctx.db, entry.id);

        return c.superjson({ ok: true, entry });
      }),

    entriesList: publicProcedure
      .input(
        z.object({
          slug: bySlugSchema.shape.slug,
          limit: z.number().min(1).max(50).optional(),
          offset: z.number().min(0).optional(),
        }),
      )
      .get(async ({ ctx, input, c }) => {
        const [ws] = await ctx.db
          .select({ id: workspace.id, ownerId: workspace.ownerId })
          .from(workspace)
          .where(eq(workspace.slug, input.slug))
          .limit(1);
        if (!ws) return c.superjson({ entries: [], total: 0 });

        const [b] = await ctx.db
          .select({
            id: board.id,
            isVisible: board.isVisible,
            isPublic: board.isPublic,
            changelogTags: board.changelogTags,
          })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b || !b.isVisible || !b.isPublic)
          return c.superjson({ entries: [], total: 0 });

        const limit = input.limit || 10;
        const offset = input.offset || 0;

        const [countResult] = await ctx.db
          .select({ count: sql<number>`count(*)::int` })
          .from(changelogEntry)
          .where(
            and(
              eq(changelogEntry.boardId, b.id),
              eq(changelogEntry.status, "published"),
            ),
          );

        const entries = await ctx.db
          .select({
            ...getTableColumns(changelogEntry),
            authorName: user.name,
            authorImage: user.image,
          })
          .from(changelogEntry)
          .leftJoin(user, eq(changelogEntry.authorId, user.id))
          .where(
            and(
              eq(changelogEntry.boardId, b.id),
              eq(changelogEntry.status, "published"),
            ),
          )
          // A pinned entry stays above newer ones on the portal.
          .orderBy(desc(changelogEntry.isPinned), desc(changelogEntry.publishedAt))
          .limit(limit)
          .offset(offset);

        type EntryWithAuthor = (typeof entries)[number];
        const authorsById = await loadEntryAuthors(
          ctx.db,
          ws,
          entries.flatMap((e: EntryWithAuthor) => getEntryAuthorIds(e)),
        );

        // The ideas each entry shipped, with their votes, for the list's "Ships 3 ideas" line.
        const relatedIds = [
          ...new Set<string>(entries.flatMap((e: EntryWithAuthor) => e.relatedPostIds ?? [])),
        ];
        const relatedById = new Map(
          (
            await getRelatedPosts(ctx.db, ws.id, {
              ids: relatedIds,
              publicOnly: true,
              withVotes: true,
            })
          ).map((related) => [related.id, related]),
        );

        const allTags = getChangelogTags(b.changelogTags);
        const tagsMap = createTagsMap(allTags);
        const entriesWithTags = entries.map((e: EntryWithAuthor) => ({
          ...e,
          relatedPostIds: undefined,
          relatedPosts: (e.relatedPostIds ?? []).flatMap((id: string) => {
            const related = relatedById.get(id);
            return related ? [related] : [];
          }),
          tags: e.tags
            .map((id: string) => tagsMap.get(id))
            .filter(
              (t: ChangelogTag | undefined): t is ChangelogTag =>
                t !== undefined,
            ),
          ...withAuthors(e, pickAuthors(getEntryAuthorIds(e), authorsById)),
        }));

        c.header(
          "Cache-Control",
          "public, max-age=15, stale-while-revalidate=60",
        );
        return c.superjson({
          entries: entriesWithTags,
          total: countResult?.count || 0,
        });
      }),

    entriesListAll: privateProcedure
      .input(
        z.object({
          slug: bySlugSchema.shape.slug,
          status: z.enum(["draft", "published"]).optional(),
          limit: z.number().min(1).max(50).optional(),
          offset: z.number().min(0).optional(),
        }),
      )
      .get(async ({ ctx, input, c }) => {
        const ws = await requireBoardManagerBySlug(ctx, input.slug);

        const [b] = await ctx.db
          .select({ id: board.id, changelogTags: board.changelogTags })
          .from(board)
          .where(
            and(
              eq(board.workspaceId, ws.id),
              eq(board.systemType, "changelog"),
            ),
          )
          .limit(1);
        if (!b)
          throw new HTTPException(404, {
            message: "Changelog board not found",
          });

        const limit = input.limit || 20;
        const offset = input.offset || 0;

        const whereConditions = [eq(changelogEntry.boardId, b.id)];
        if (input.status) {
          whereConditions.push(eq(changelogEntry.status, input.status));
        }

        const [countResult] = await ctx.db
          .select({ count: sql<number>`count(*)::int` })
          .from(changelogEntry)
          .where(and(...whereConditions));

        const entries = await ctx.db
          .select()
          .from(changelogEntry)
          .where(and(...whereConditions))
          .orderBy(
            desc(
              sql`coalesce(${changelogEntry.publishedAt}, ${changelogEntry.createdAt})`,
            ),
            desc(changelogEntry.createdAt),
          )
          .limit(limit)
          .offset(offset);

        const allTags = getChangelogTags(b.changelogTags);
        const tagsMap = createTagsMap(allTags);
        type Entry = (typeof entries)[number];
        const entriesWithTags = entries.map((e: Entry) => ({
          ...e,
          tags: e.tags
            .map((id: string) => tagsMap.get(id))
            .filter(
              (t: ChangelogTag | undefined): t is ChangelogTag =>
                t !== undefined,
            ),
        }));

        return c.superjson({
          entries: entriesWithTags,
          total: countResult?.count || 0,
          availableTags: allTags,
        });
      }),
  });
}
