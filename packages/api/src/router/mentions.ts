import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { privateProcedure } from "../jstack";
import {
  board,
  changelogEntry,
  changelogMention,
  comment,
  commentEmojiReaction,
  commentMention,
  post,
  user,
  workspace,
} from "@featul/db";
import {
  mentionsArchiveInputSchema,
  mentionsListInputSchema,
  mentionsMarkReadInputSchema,
  mentionsWorkspaceInputSchema,
} from "../validators/comment";

/** The comment mentions that belong to one workspace. */
function commentMentionIdsIn(db: any, workspaceSlug: string) {
  return db
    .select({ id: commentMention.id })
    .from(commentMention)
    .innerJoin(comment, eq(commentMention.commentId, comment.id))
    .innerJoin(post, eq(comment.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .innerJoin(workspace, eq(board.workspaceId, workspace.id))
    .where(eq(workspace.slug, workspaceSlug));
}

/** The changelog mentions that belong to one workspace. */
function changelogMentionIdsIn(db: any, workspaceSlug: string) {
  return db
    .select({ id: changelogMention.id })
    .from(changelogMention)
    .innerJoin(changelogEntry, eq(changelogMention.entryId, changelogEntry.id))
    .innerJoin(board, eq(changelogEntry.boardId, board.id))
    .innerJoin(workspace, eq(board.workspaceId, workspace.id))
    .where(eq(workspace.slug, workspaceSlug));
}

export function createCommentMentionProcedures() {
  return {
    mentionsList: privateProcedure
      .input(mentionsListInputSchema.optional())
      .get(async ({ ctx, input, c }) => {
        const userId = ctx.session.user.id;
        const limit = Math.min(Math.max(Number(input?.limit || 50), 1), 100);
        const archived = input?.view === "archived";
        const workspaceSlug = input?.workspaceSlug;

        const commentRows: Array<{
          id: string;
          isRead: boolean | null;
          archivedAt: Date | null;
          createdAt: Date;
          commentId: string;
          commentContent: string;
          commentMetadata: { mentions?: string[]; format?: "markdown" } | null;
          commentStatus: string | null;
          postId: string;
          postSlug: string;
          postTitle: string;
          postStatus: string | null;
          postLocked: boolean | null;
          allowComments: boolean;
          workspaceSlug: string;
          authorName: string | null;
          authorImage: string | null;
        }> = await ctx.db
          .select({
            id: commentMention.id,
            isRead: commentMention.isRead,
            archivedAt: commentMention.archivedAt,
            createdAt: commentMention.createdAt,
            commentId: comment.id,
            commentContent: comment.content,
            commentMetadata: comment.metadata,
            commentStatus: comment.status,
            postId: post.id,
            postSlug: post.slug,
            postTitle: post.title,
            postStatus: post.roadmapStatus,
            postLocked: post.isLocked,
            allowComments: board.allowComments,
            workspaceSlug: workspace.slug,
            authorName: comment.authorName,
            authorImage: user.image,
          })
          .from(commentMention)
          .innerJoin(comment, eq(commentMention.commentId, comment.id))
          .innerJoin(user, eq(comment.authorId, user.id))
          .innerJoin(post, eq(comment.postId, post.id))
          .innerJoin(board, eq(post.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .where(
            and(
              eq(commentMention.mentionedUserId, userId),
              archived
                ? isNotNull(commentMention.archivedAt)
                : isNull(commentMention.archivedAt),
              workspaceSlug ? eq(workspace.slug, workspaceSlug) : undefined,
            ),
          )
          .orderBy(desc(commentMention.createdAt))
          .limit(limit);

        const changelogRows: Array<{
          id: string;
          isRead: boolean | null;
          createdAt: Date;
          entryId: string;
          entrySlug: string;
          entryTitle: string;
          entryStatus: "draft" | "published";
          workspaceSlug: string;
          authorName: string;
          authorImage: string | null;
        }> = await ctx.db
          .select({
            id: changelogMention.id,
            isRead: changelogMention.isRead,
            createdAt: changelogMention.createdAt,
            entryId: changelogEntry.id,
            entrySlug: changelogEntry.slug,
            entryTitle: changelogEntry.title,
            entryStatus: changelogEntry.status,
            workspaceSlug: workspace.slug,
            authorName: user.name,
            authorImage: user.image,
          })
          .from(changelogMention)
          .innerJoin(changelogEntry, eq(changelogMention.entryId, changelogEntry.id))
          .innerJoin(board, eq(changelogEntry.boardId, board.id))
          .innerJoin(workspace, eq(board.workspaceId, workspace.id))
          .innerJoin(user, eq(changelogMention.mentionedBy, user.id))
          .where(
            and(
              eq(changelogMention.mentionedUserId, userId),
              archived
                ? isNotNull(changelogMention.archivedAt)
                : isNull(changelogMention.archivedAt),
              workspaceSlug ? eq(workspace.slug, workspaceSlug) : undefined,
            ),
          )
          .orderBy(desc(changelogMention.createdAt))
          .limit(limit);

        // The 👍 on each mentioning comment, so it can be given from the inbox.
        const commentIds = commentRows.map((row) => row.commentId);
        const likes: Array<{ commentId: string; count: number; mine: boolean | null }> = commentIds.length
          ? await ctx.db
              .select({
                commentId: commentEmojiReaction.commentId,
                count: sql<number>`count(*)`,
                mine: sql<boolean>`bool_or(${commentEmojiReaction.userId} = ${userId})`,
              })
              .from(commentEmojiReaction)
              .where(
                and(
                  inArray(commentEmojiReaction.commentId, commentIds),
                  eq(commentEmojiReaction.emoji, "👍"),
                ),
              )
              .groupBy(commentEmojiReaction.commentId)
          : [];
        const likesByComment = new Map(likes.map((like) => [like.commentId, like]));

        const notifications = [
          ...commentRows.map((row) => {
            const like = likesByComment.get(row.commentId);
            const visible = row.commentStatus === "published";
            return {
              id: `comment:${row.id}`,
              type: "feedback" as const,
              isRead: row.isRead,
              isArchived: Boolean(row.archivedAt),
              createdAt: row.createdAt,
              path: `/board/p/${row.postSlug}`,
              workspaceSlug: row.workspaceSlug,
              postId: row.postId,
              postSlug: row.postSlug,
              postTitle: row.postTitle,
              postStatus: row.postStatus,
              commentId: row.commentId,
              excerpt: visible ? row.commentContent.slice(0, 600) : null,
              format: row.commentMetadata?.format ?? null,
              mentionNames: row.commentMetadata?.mentions ?? [],
              likes: Number(like?.count ?? 0),
              liked: Boolean(like?.mine),
              canReply: visible && !row.postLocked && row.allowComments,
              authorName: row.authorName,
              authorImage: row.authorImage,
            };
          }),
          ...changelogRows.map((row) => ({
            id: `changelog:${row.id}`,
            type: "changelog" as const,
            isRead: row.isRead,
            isArchived: archived,
            createdAt: row.createdAt,
            path: `/changelog/p/${row.entrySlug}`,
            workspaceSlug: row.workspaceSlug,
            entryId: row.entryId,
            entrySlug: row.entrySlug,
            entryTitle: row.entryTitle,
            entryStatus: row.entryStatus,
            authorName: row.authorName,
            authorImage: row.authorImage,
          })),
        ]
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          )
          .slice(0, limit);

        return c.superjson({ notifications });
      }),

    mentionsArchive: privateProcedure
      .input(mentionsArchiveInputSchema)
      .post(async ({ ctx, input, c }) => {
        const userId = ctx.session.user.id;
        const [kind, mentionId] = input.id.split(":", 2);
        if (!mentionId || (kind !== "comment" && kind !== "changelog")) {
          throw new HTTPException(400, { message: "Unknown notification" });
        }
        // Archiving reads it too; bringing it back leaves it read.
        const values = input.archived
          ? { archivedAt: new Date(), isRead: true }
          : { archivedAt: null };

        if (kind === "changelog") {
          await ctx.db
            .update(changelogMention)
            .set(values)
            .where(
              and(
                eq(changelogMention.id, mentionId),
                eq(changelogMention.mentionedUserId, userId),
              ),
            );
        } else {
          await ctx.db
            .update(commentMention)
            .set(values)
            .where(
              and(
                eq(commentMention.id, mentionId),
                eq(commentMention.mentionedUserId, userId),
              ),
            );
        }

        return c.superjson({ success: true });
      }),

    mentionsCount: privateProcedure
      .input(mentionsWorkspaceInputSchema.optional())
      .get(async ({ ctx, input, c }) => {
      const userId = ctx.session.user.id;
      const workspaceSlug = input?.workspaceSlug;
      const [commentUnread] = await ctx.db
        .select({ count: sql<number>`count(*)` })
        .from(commentMention)
        .where(
          and(
            eq(commentMention.mentionedUserId, userId),
            eq(commentMention.isRead, false),
            isNull(commentMention.archivedAt),
            workspaceSlug
              ? inArray(commentMention.id, commentMentionIdsIn(ctx.db, workspaceSlug))
              : undefined,
          ),
        );

      const [changelogUnread] = await ctx.db
        .select({ count: sql<number>`count(*)` })
        .from(changelogMention)
        .where(
          and(
            eq(changelogMention.mentionedUserId, userId),
            eq(changelogMention.isRead, false),
            isNull(changelogMention.archivedAt),
            workspaceSlug
              ? inArray(changelogMention.id, changelogMentionIdsIn(ctx.db, workspaceSlug))
              : undefined,
          ),
        );

      const unread =
        Number(commentUnread?.count || 0) + Number(changelogUnread?.count || 0);
      return c.superjson({ unread });
      }),

    mentionsMarkRead: privateProcedure
      .input(mentionsMarkReadInputSchema)
      .post(async ({ ctx, input, c }) => {
        const userId = ctx.session.user.id;
        const rawId = input.id;
        const [prefix, parsedMentionId] = rawId.split(":", 2);
        const kind = parsedMentionId ? prefix : "comment";
        const mentionId = parsedMentionId ?? rawId;

        if (kind === "changelog") {
          await ctx.db
            .update(changelogMention)
            .set({ isRead: true })
            .where(
              and(
                eq(changelogMention.id, mentionId),
                eq(changelogMention.mentionedUserId, userId),
              ),
            );
        } else if (kind === "comment") {
          await ctx.db
            .update(commentMention)
            .set({ isRead: true })
            .where(
              and(
                eq(commentMention.id, mentionId),
                eq(commentMention.mentionedUserId, userId),
              ),
            );
        } else {
          await ctx.db
            .update(commentMention)
            .set({ isRead: true })
            .where(
              and(
                eq(commentMention.id, mentionId),
                eq(commentMention.mentionedUserId, userId),
              ),
            );
          await ctx.db
            .update(changelogMention)
            .set({ isRead: true })
            .where(
              and(
                eq(changelogMention.id, mentionId),
                eq(changelogMention.mentionedUserId, userId),
              ),
            );
        }

        return c.superjson({ success: true });
      }),

    mentionsMarkAllRead: privateProcedure
      .input(mentionsWorkspaceInputSchema.optional())
      .post(async ({ ctx, input, c }) => {
      const userId = ctx.session.user.id;
      const workspaceSlug = input?.workspaceSlug;
      await ctx.db
        .update(commentMention)
        .set({ isRead: true })
        .where(
          and(
            eq(commentMention.mentionedUserId, userId),
            eq(commentMention.isRead, false),
            workspaceSlug
              ? inArray(commentMention.id, commentMentionIdsIn(ctx.db, workspaceSlug))
              : undefined,
          ),
        );
      await ctx.db
        .update(changelogMention)
        .set({ isRead: true })
        .where(
          and(
            eq(changelogMention.mentionedUserId, userId),
            eq(changelogMention.isRead, false),
            workspaceSlug
              ? inArray(changelogMention.id, changelogMentionIdsIn(ctx.db, workspaceSlug))
              : undefined,
          ),
        );
      return c.superjson({ success: true });
      }),
  };
}
