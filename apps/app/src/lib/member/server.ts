import {
  board,
  comment,
  db,
  post,
  vote,
  workspace,
  workspaceMember,
} from "@featul/db";
import { loadMemberActivityPage, loadMemberActivitySlots } from "@featul/api/member/load";
import { loadMemberCounts, loadTeamDirectory } from "@featul/api/member/directory";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { ActivityMetadata, PaginatedActivity } from "@/types/activity";
import { teamQueryKeys } from "@/lib/team/keys";

/** Owner or active member; otherwise no access. */
async function getWorkspaceForMemberAccess(slug: string, viewerId: string) {
  const [workspaceRow] = await db
    .select({ id: workspace.id, ownerId: workspace.ownerId })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1);

  if (!workspaceRow) return null;
  if (workspaceRow.ownerId === viewerId) return workspaceRow;

  const [membership] = await db
    .select({ id: workspaceMember.id })
    .from(workspaceMember)
    .where(
      and(
        eq(workspaceMember.workspaceId, workspaceRow.id),
        eq(workspaceMember.userId, viewerId),
        eq(workspaceMember.isActive, true),
      ),
    )
    .limit(1);

  return membership ? workspaceRow : null;
}

/** Member stats and top posts; empty when the viewer cannot access. */
export async function loadMemberStats(
  slug: string,
  memberUserId: string,
  viewerUserId: string,
): Promise<{
  stats: { posts: number; comments: number; upvotes: number };
  topPosts: Array<{
    id: string;
    title: string;
    slug: string;
    upvotes: number;
    status?: string | null;
  }>;
}> {
  const workspaceRow = await getWorkspaceForMemberAccess(slug, viewerUserId);
  if (!workspaceRow) {
    return {
      stats: { posts: 0, comments: 0, upvotes: 0 },
      topPosts: [],
    };
  }

  const [postsCountRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceRow.id),
        eq(post.authorId, memberUserId),
      ),
    )
    .limit(1);

  const [commentsCountRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(comment)
    .innerJoin(post, eq(comment.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceRow.id),
        eq(comment.authorId, memberUserId),
      ),
    )
    .limit(1);

  const [postVotesCountRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(vote)
    .innerJoin(post, eq(vote.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceRow.id),
        eq(vote.userId, memberUserId),
        isNull(vote.commentId),
      ),
    )
    .limit(1);

  const [commentVotesCountRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(vote)
    .innerJoin(comment, eq(vote.commentId, comment.id))
    .innerJoin(post, eq(comment.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceRow.id),
        eq(vote.userId, memberUserId),
        isNull(vote.postId),
      ),
    )
    .limit(1);

  const topPosts = await db
    .select({
      id: post.id,
      title: post.title,
      slug: post.slug,
      upvotes: post.upvotes,
      status: post.roadmapStatus,
    })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceRow.id),
        eq(post.authorId, memberUserId),
      ),
    )
    .orderBy(
      sql`coalesce(${post.upvotes}, 0) desc`,
      sql`coalesce(${post.createdAt}, now()) desc`,
    )
    .limit(5);

  return {
    stats: {
      posts: Number(postsCountRow?.count || 0),
      comments: Number(commentsCountRow?.count || 0),
      upvotes:
        Number(postVotesCountRow?.count || 0) +
        Number(commentVotesCountRow?.count || 0),
    },
    topPosts: topPosts.map((topPost) => ({
      id: topPost.id,
      title: topPost.title,
      slug: topPost.slug,
      upvotes: Number(topPost.upvotes || 0),
      status: topPost.status ?? null,
    })),
  };
}

/** Paginated member activity; empty when the viewer cannot access. */
export async function loadMemberActivity(
  slug: string,
  memberUserId: string,
  viewerUserId: string,
  cursor?: string,
  limit: number = 20,
): Promise<PaginatedActivity> {
  const workspaceRow = await getWorkspaceForMemberAccess(slug, viewerUserId);
  if (!workspaceRow) {
    return { items: [], nextCursor: null };
  }

  const activityPage = await loadMemberActivityPage({
    database: db,
    workspaceId: workspaceRow.id,
    memberUserId,
    cursor,
    limit,
  });

  return {
    items: activityPage.items.map((item) => ({
      ...item,
      createdAt: item.createdAt ?? new Date(0).toISOString(),
      metadata:
        item.metadata && typeof item.metadata === "object"
          ? (item.metadata as ActivityMetadata)
          : undefined,
    })),
    nextCursor: activityPage.nextCursor,
  };
}

/** When a member acted, for the heatmap; empty when the viewer cannot access. */
export async function loadMemberHeatmap(slug: string, memberUserId: string, viewerUserId: string) {
  const workspaceRow = await getWorkspaceForMemberAccess(slug, viewerUserId);
  return workspaceRow ? loadMemberActivitySlots(db, workspaceRow.id, memberUserId) : [];
}

/** What the members table starts from; null when the viewer cannot access. */
export async function loadMemberTable(slug: string, viewerUserId: string) {
  const workspaceRow = await getWorkspaceForMemberAccess(slug, viewerUserId);
  if (!workspaceRow) return null;
  const [directory, counts] = await Promise.all([
    loadTeamDirectory(db, workspaceRow),
    loadMemberCounts(db, workspaceRow.id),
  ]);
  return { directory: { ...directory, meId: viewerUserId }, counts };
}

/** Query cache entries for one member, so their side peek is drawn with the page. */
export async function seedMember(slug: string, memberUserId: string, viewerUserId: string) {
  const [stats, activity, slots] = await Promise.all([
    loadMemberStats(slug, memberUserId, viewerUserId),
    loadMemberActivity(slug, memberUserId, viewerUserId),
    loadMemberHeatmap(slug, memberUserId, viewerUserId),
  ]);
  return [
    { queryKey: teamQueryKeys.memberStats(slug, memberUserId), data: stats },
    { queryKey: teamQueryKeys.memberActivitySlots(slug, memberUserId), data: slots },
    {
      queryKey: teamQueryKeys.memberActivity(slug, memberUserId, "all", "all"),
      data: { pages: [activity], pageParams: [""] },
    },
  ];
}
