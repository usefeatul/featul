import type { InitialActivity } from "@/types/activity";
import { getDashboardDesign } from "@/lib/dashboard/server";
import {
  db,
  board,
  post,
  user,
  widgetUser,
  workspaceMember,
  postTag,
  tag,
  postReport,
} from "@featul/db";
import { and, eq, sql } from "drizzle-orm";
import { readHasVotedForPost } from "@/lib/vote.server";
import { getServerSession } from "@featul/auth/session";
import { avatarSeed, listRecentVoters } from "@featul/api/post/voters";
import { getPostNavigation, normalizeStatus } from "@/lib/workspace";
import { normalizeSlugList } from "@/utils/search/params";
import {
  buildPostSelect,
  ensureAuthorAvatar,
  loadMergedPostData,
  loadPostComments,
  loadWorkspaceBySlug,
} from "@/lib/request/detail";
import type { RequestDetailData } from "@/types/request";
import type { CommentData } from "@/types/comment";
import { parseRequestFiltersFromRecord } from "@/utils/request/filters";
import { isOnboardingPost } from "@/lib/onboarding/post";
import { canViewPrivatePosts } from "@/lib/post-visibility";

export type RequestDetailSearchParams = Record<
  string,
  string | string[] | undefined
>;

export type RequestDetailNavigation = {
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
};

export type RequestDetailPageData = {
  workspaceSlug: string;
  post: RequestDetailData;
  initialComments: CommentData[];
  initialActivity?: InitialActivity;
  initialCollapsedIds: string[];
  navigation: RequestDetailNavigation;
};

type PMetadata = {
  attachments?: { name: string; url: string; type: string }[];
  integrations?: { github?: string; jira?: string };
  customFields?: Record<string, unknown>;
  fingerprint?: string;
};

type RawPostRecord = RequestDetailData & {
  authorId: string | null;
  widgetUserId: string | null;
  metadata: PMetadata | null;
  author: {
    name: string | null;
    image: string | null;
    email: string | null;
  } | null;
};

/** Dashboard post detail, comments, and prev/next using list filters. */
export async function loadRequestDetailPageData({
  workspaceSlug,
  postSlug,
  searchParams,
}: {
  workspaceSlug: string;
  postSlug: string;
  searchParams?: RequestDetailSearchParams;
}): Promise<RequestDetailPageData | null> {
  const ws = await loadWorkspaceBySlug(workspaceSlug);
  if (!ws) return null;

  const rawPost = await loadPostWithAuthorAndBoard(ws.id, postSlug);
  if (!rawPost) return null;
  if (rawPost.isPrivate && !(await canViewPrivatePosts(ws.id, ws.ownerId))) {
    return null;
  }

  // Read before ensureAuthorAvatar fills in a stand-in for guests.
  const authorPhoto = rawPost.author?.image ?? null;
  const fingerprint = rawPost.metadata?.fingerprint;
  const authorSeed = avatarSeed(
    rawPost.authorId || rawPost.widgetUserId || fingerprint || rawPost.id,
  );
  const postWithAuthor = ensureAuthorAvatar(rawPost);
  // These reads only depend on the resolved post, not on one another.
  const [
    { role, isOwner },
    tags,
    hasVoted,
    { initialComments, initialCollapsedIds, initialActivity },
    navigation,
    voters,
  ] = await Promise.all([
    loadAuthorRoleAndOwnership({
      workspaceId: ws.id,
      workspaceOwnerId: ws.ownerId,
      authorId: rawPost.authorId,
    }),
    loadPostTags(rawPost.id),
    readHasVotedForPost(rawPost.id),
    loadPostComments(rawPost.id, "workspace"),
    loadNavigation({
      workspaceSlug,
      postId: rawPost.id,
      searchParams,
    }),
    getServerSession()
      .then((session) => listRecentVoters(db, rawPost.id, session?.user?.id ?? null))
      // The avatars are a nicety: never fail the page over them.
      .catch(() => ({ voters: [], userIds: [] })),
  ]);

  let reportCount = 0;
  if (isOwner) {
    const [row] = await db
      .select({ count: sql<number>`count(*)` })
      .from(postReport)
      .where(eq(postReport.postId, rawPost.id))
      .limit(1);
    reportCount = Number(row?.count || 0);
  }

  const post: RequestDetailData = {
    ...postWithAuthor,
    role,
    isOwner,
    isFeatul: rawPost.authorId === "featul-founder",
    isOnboarding: isOnboardingPost(rawPost.metadata),
    tags,
    hasVoted,
    voters,
    authorPhoto,
    authorSeed,
    reportCount,
  } as RequestDetailData & { reportCount: number };

  return {
    workspaceSlug,
    post,
    initialComments,
    initialActivity,
    initialCollapsedIds,
    navigation,
  };
}

/** Feedback post with author, merge sources, and board (excludes system boards). */
async function loadPostWithAuthorAndBoard(
  workspaceId: string,
  postSlug: string,
): Promise<RawPostRecord | null> {
  const [p] = await db
    .select(
      buildPostSelect({
        boardIsPublic: board.isPublic,
        boardIsVisible: board.isVisible,
      }),
    )
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .leftJoin(user, eq(post.authorId, user.id))
    .leftJoin(widgetUser, eq(post.widgetUserId, widgetUser.id))
    .where(
      and(
        eq(board.workspaceId, workspaceId),
        sql`(board.system_type is null or board.system_type not in ('roadmap','changelog'))`,
        eq(post.slug, postSlug),
      ),
    )
    .limit(1);

  if (!p) return null;
  const { mergedCount, mergedInto, mergedSources } = await loadMergedPostData({
    workspaceId,
    postId: p.id,
    duplicateOfId: p.duplicateOfId,
    includeSources: true,
  });

  return {
    ...p,
    publishedAt: p.publishedAt ? new Date(p.publishedAt).toISOString() : null,
    createdAt: new Date(p.createdAt).toISOString(),
    updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null,
    mergedCount,
    mergedInto,
    mergedSources,
  } as RawPostRecord;
}

/** Author role in this workspace; owners are treated as admin. */
async function loadAuthorRoleAndOwnership({
  workspaceId,
  workspaceOwnerId,
  authorId,
}: {
  workspaceId: string;
  workspaceOwnerId: string;
  authorId: string | null;
}): Promise<{ role: "admin" | "member" | "viewer" | null; isOwner: boolean }> {
  let role: "admin" | "member" | "viewer" | null = null;
  let isOwner = false;

  if (!authorId) {
    return { role, isOwner };
  }

  isOwner = authorId === workspaceOwnerId;

  if (isOwner) {
    role = "admin";
  } else {
    const [member] = await db
      .select({ role: workspaceMember.role })
      .from(workspaceMember)
      .where(
        and(
          eq(workspaceMember.workspaceId, workspaceId),
          eq(workspaceMember.userId, authorId),
        ),
      )
      .limit(1);

    role = (member?.role as "admin" | "member" | "viewer") || null;
  }

  return { role, isOwner };
}

/** Tag rows attached to the post. */
async function loadPostTags(postId: string) {
  return db
    .select({ id: tag.id, name: tag.name, slug: tag.slug, color: tag.color })
    .from(postTag)
    .innerJoin(tag, eq(postTag.tagId, tag.id))
    .where(eq(postTag.postId, postId));
}

/** Prev/next posts using the same filters as the list URL. */
async function loadNavigation({
  workspaceSlug,
  postId,
  searchParams,
}: {
  workspaceSlug: string;
  postId: string;
  searchParams?: RequestDetailSearchParams;
}): Promise<RequestDetailNavigation> {
  const sp = searchParams ?? {};

  const {
    status: statusRaw,
    board: boardRaw,
    tag: tagRaw,
    author: authorIds,
    order,
    search,
  } = parseRequestFiltersFromRecord(sp);

  const navigation = await getPostNavigation(workspaceSlug, postId, {
    statuses: statusRaw.map(normalizeStatus),
    boardSlugs: normalizeSlugList(boardRaw),
    tagSlugs: normalizeSlugList(tagRaw),
    authorIds,
    order,
    search,
    groupByStatus: (await getDashboardDesign()) !== "classic",
  });

  return {
    prev: navigation.prev
      ? { slug: navigation.prev.slug, title: navigation.prev.title }
      : null,
    next: navigation.next
      ? { slug: navigation.next.slug, title: navigation.next.title }
      : null,
  };
}
