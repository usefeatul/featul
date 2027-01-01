import { getBillingUsage } from "@/lib/billing";
import { getHelpSettings } from "@featul/api/help/queries";
import type { BillingUsage } from "@/types/billing";
import {
  db,
  workspace,
  workspaceMember,
  brandingConfig,
  board,
  post,
  postTag,
  tag,
  workspaceDomain,
  workspaceInvite,
  user,
  widgetUser,
  workspaceIntegration,
  postReport,
  subscription,
} from "@featul/db";
import { resolvePostAuthorImage } from "@/lib/author/avatar";
import { isOnboardingPost, getOnboardingPostKind } from "@/lib/onboarding/post";
import { canViewPrivatePosts } from "@/lib/post-visibility";
import {
  eq,
  and,
  or,
  isNull,
  inArray,
  desc,
  asc,
  sql,
  type SQL,
} from "drizzle-orm";
import type { RequestItemRow } from "@/lib/request/item";
import type {
  ChangelogTag,
  FeedbackBoardSettings,
  FeedbackTag,
  Integration,
} from "@/types/settings";
import type { BrandingConfig } from "../types/branding";
import type { Member, Invite } from "../types/team";
import type { DomainInfo } from "../types/domain";
import { buildPostFtsFilter } from "@featul/api/post/search";
import {
  STALE_STATUS_KEY,
  STALE_THRESHOLD_DAYS,
  isStaleStatusFilter,
} from "@featul/api/shared/stale";
import {
  LOW_INTERACTION_MAX_UPVOTES,
  LOW_INTERACTION_STATUS_KEY,
  LOW_INTERACTION_THRESHOLD_DAYS,
  isLowInteractionStatusFilter,
} from "@featul/api/shared/low-interaction";
import {
  SNOOZED_STATUS_KEY,
  isSnoozedStatusFilter,
} from "@featul/api/shared/snooze";
import { getEffectiveWorkspacePlan } from "@featul/auth/billing";
import { isWorkspaceTrialEligible } from "@featul/auth/billing/policy";
import { isAccountTrialEligible } from "@featul/auth/billing/trial";
import {
  getBrandingBySlug,
  getBrandingColorsBySlug,
  getSidebarPositionBySlug,
} from "@/lib/workspace/branding";
import {
  getWorkspaceBySlugRecord,
  getWorkspaceIdBySlug,
} from "@/lib/workspace/slug";

export { getBrandingBySlug, getBrandingColorsBySlug, getSidebarPositionBySlug };

/** First owned workspace slug, else first active membership. */
export async function findFirstAccessibleWorkspaceSlug(
  userId: string,
): Promise<string | null> {
  const [owned] = await db
    .select({ slug: workspace.slug })
    .from(workspace)
    .where(eq(workspace.ownerId, userId))
    .limit(1);

  if (owned?.slug) return owned.slug;

  const [memberWs] = await db
    .select({ slug: workspace.slug })
    .from(workspaceMember)
    .innerJoin(workspace, eq(workspaceMember.workspaceId, workspace.id))
    .where(
      and(
        eq(workspaceMember.userId, userId),
        eq(workspaceMember.isActive, true),
      ),
    )
    .limit(1);

  return memberWs?.slug || null;
}

/** Canonical roadmap status, including stale, low-traction, and snoozed filter keys. */
export function normalizeStatus(s: string): string {
  const raw = (s || "").trim().toLowerCase();
  const t = raw.replace(/-/g, "");
  const map: Record<string, string> = {
    pending: "pending",
    review: "review",
    planned: "planned",
    progress: "progress",
    completed: "completed",
    closed: "closed",
    stale: STALE_STATUS_KEY,
    lowtraction: LOW_INTERACTION_STATUS_KEY,
    lowinteraction: LOW_INTERACTION_STATUS_KEY,
    snoozed: SNOOZED_STATUS_KEY,
  };
  return map[t] || raw;
}

/** Open, non-completed posts older than the stale threshold. */
function buildStalePostCondition(): SQL {
  return and(
    sql`(${post.roadmapStatus} IS NULL OR ${post.roadmapStatus} NOT IN ('completed', 'closed'))`,
    sql`COALESCE(${post.updatedAt}, ${post.publishedAt}, ${post.createdAt}) < NOW() - (${STALE_THRESHOLD_DAYS} * INTERVAL '1 day')`,
  ) as SQL;
}

/** Open posts submitted 5+ days ago with no extra upvotes and no comments. */
function buildLowInteractionPostCondition(): SQL {
  return and(
    sql`(${post.roadmapStatus} IS NULL OR ${post.roadmapStatus} NOT IN ('completed', 'closed'))`,
    sql`COALESCE(${post.publishedAt}, ${post.createdAt}) < NOW() - (${LOW_INTERACTION_THRESHOLD_DAYS} * INTERVAL '1 day')`,
    sql`COALESCE(${post.upvotes}, 0) <= ${LOW_INTERACTION_MAX_UPVOTES}`,
    sql`COALESCE(${post.commentCount}, 0) = 0`,
  ) as SQL;
}

/** Posts whose snooze is still in the future. */
function buildActiveSnoozeCondition(): SQL {
  return sql`(${post.snoozedUntil} IS NOT NULL AND ${post.snoozedUntil} > NOW())`;
}

function buildNotActivelySnoozedCondition(): SQL {
  return sql`(${post.snoozedUntil} IS NULL OR ${post.snoozedUntil} <= NOW())`;
}

/** A post's status as one of the dashboard groups; unset counts as pending. */
const postGroupStatus = sql<string>`coalesce(${post.roadmapStatus}, 'pending')`;

/** Sort key that keeps each status group together, in `REQUEST_GROUP_ORDER`. */
const postGroupRank = sql`case ${postGroupStatus} when 'review' then 1 when 'planned' then 2 when 'progress' then 3 when 'completed' then 4 when 'closed' then 5 else 0 end`;

type PostFilterOptions = {
  authorIds?: string[];
  statuses?: string[];
  boardSlugs?: string[];
  tagSlugs?: string[];
  search?: string;
  publicOnly?: boolean;
};

type NormalizedPostFilters = {
  matchStatuses: string[];
  boardSlugs: string[];
  tagSlugs: string[];
  search: string;
  publicOnly: boolean;
  authorIds: string[];
};

function normalizePostFilters(opts?: PostFilterOptions): NormalizedPostFilters {
  const normalizedStatuses = (opts?.statuses || [])
    .map(normalizeStatus)
    .filter(Boolean);
  const matchStatuses = Array.from(new Set(normalizedStatuses));
  const boardSlugs = (opts?.boardSlugs || [])
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const tagSlugs = (opts?.tagSlugs || [])
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const search = (opts?.search || "").trim();
  const publicOnly = Boolean(opts?.publicOnly);
  const authorIds = (opts?.authorIds || []).map((s) => s.trim()).filter(Boolean);
  return { matchStatuses, boardSlugs, tagSlugs, search, publicOnly, authorIds };
}

function resolvePostOrder(order?: "newest" | "oldest" | "likes") {
  const orderParam = String(order || "newest").toLowerCase();
  const dateCol = sql`COALESCE(${post.publishedAt}, ${post.createdAt})`;
  if (orderParam === "oldest") return asc(dateCol);
  if (orderParam === "likes") return desc(post.upvotes);
  return desc(dateCol);
}

async function resolveTagPostIds(
  workspaceId: string,
  tagSlugs: string[],
  publicOnly: boolean,
): Promise<string[]> {
  if (tagSlugs.length === 0) return [];
  const rows = await db
    .select({ postId: postTag.postId })
    .from(postTag)
    .innerJoin(tag, eq(postTag.tagId, tag.id))
    .innerJoin(post, eq(postTag.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, workspaceId),
        eq(board.isSystem, false),
        ...(publicOnly ? [eq(board.isPublic, true), eq(board.isVisible, true), eq(board.isActive, true)] : []),
        inArray(tag.slug, tagSlugs),
      ),
    );
  return Array.from(new Set(rows.map((r) => r.postId)));
}

/** Combines board, status, snooze, tag, and search filters. */
function buildPostFilters({
  workspaceId,
  matchStatuses,
  boardSlugs,
  tagPostIds,
  search,
  publicOnly,
  includePrivate = false,
  authorIds = [],
}: {
  authorIds?: string[];
  workspaceId: string;
  matchStatuses: string[];
  boardSlugs: string[];
  tagPostIds: string[] | null;
  search: string;
  publicOnly: boolean;
  /** Team-only posts; pass only for a confirmed workspace member. */
  includePrivate?: boolean;
}): SQL[] {
  const filters: SQL[] = [
    eq(board.workspaceId, workspaceId),
    eq(board.isSystem, false),
  ];
  if (publicOnly) {
    filters.push(eq(board.isPublic, true), eq(board.isVisible, true), eq(board.isActive, true), eq(post.status, "published"));
  }
  if (publicOnly || !includePrivate) {
    filters.push(eq(post.isPrivate, false));
  }
  const wantsStale = matchStatuses.some(isStaleStatusFilter);
  const wantsLowInteraction = matchStatuses.some(isLowInteractionStatusFilter);
  const wantsSnoozed = matchStatuses.some(isSnoozedStatusFilter);
  const roadmapStatuses = matchStatuses.filter(
    (s) =>
      !isStaleStatusFilter(s) &&
      !isLowInteractionStatusFilter(s) &&
      !isSnoozedStatusFilter(s),
  );
  const roadmapStatusFilter =
    roadmapStatuses.length === 0
      ? undefined
      : roadmapStatuses.includes("pending")
        ? or(
            inArray(post.roadmapStatus, roadmapStatuses),
            isNull(post.roadmapStatus),
          )
        : inArray(post.roadmapStatus, roadmapStatuses);

  if (wantsSnoozed) {
    filters.push(buildActiveSnoozeCondition());
  } else {
    filters.push(buildNotActivelySnoozedCondition());
  }

  if (wantsStale) {
    filters.push(buildStalePostCondition());
    if (roadmapStatusFilter) filters.push(roadmapStatusFilter);
  } else if (roadmapStatusFilter) {
    filters.push(roadmapStatusFilter);
  }
  if (wantsLowInteraction) {
    filters.push(buildLowInteractionPostCondition());
  }
  if (boardSlugs.length > 0) filters.push(inArray(board.slug, boardSlugs));
  // Anonymous posts stay unattributed, so filtering by person never reveals them.
  if (authorIds.length > 0)
    filters.push(
      inArray(post.authorId, authorIds),
      sql`coalesce(${post.isAnonymous}, false) = false`,
    );
  if (tagPostIds && tagPostIds.length > 0)
    filters.push(inArray(post.id, tagPostIds));
  const ftsFilter = buildPostFtsFilter(search);
  if (ftsFilter) filters.push(ftsFilter);
  return filters;
}

/** Workspace by slug without timezone; plan is the effective plan. */
export async function getWorkspaceBySlug(slug: string): Promise<{
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  logo?: string | null;
  domain?: string | null;
  customDomain?: string | null;
  plan?: "free" | "starter" | "professional" | null;
} | null> {
  const ws = await getWorkspaceBySlugRecord(slug);
  if (!ws) return null;
  return {
    id: ws.id,
    name: ws.name,
    slug: ws.slug,
    ownerId: ws.ownerId,
    logo: ws.logo,
    domain: ws.domain,
    customDomain: ws.customDomain,
    plan: ws.plan,
  };
}

/** Custom-domain status/host, or domain null when unset. */
export async function getWorkspaceDomainInfoBySlug(
  slug: string,
): Promise<{ domain: { status: string; host?: string } | null } | null> {
  const workspaceId = await getWorkspaceIdBySlug(slug);
  if (!workspaceId) return { domain: null };
  const [d] = await db
    .select({ status: workspaceDomain.status, host: workspaceDomain.host })
    .from(workspaceDomain)
    .where(eq(workspaceDomain.workspaceId, workspaceId))
    .limit(1);
  if (!d) return { domain: null };
  return { domain: { status: d.status, host: d.host } };
}

export async function getWorkspaceTimezoneBySlug(
  slug: string,
): Promise<string | null> {
  const ws = await getWorkspaceBySlugRecord(slug);
  return ws?.timezone || null;
}

/** Owned and active-member workspaces, de-duplicated, with effective plans. */
export async function listUserWorkspaces(
  userId: string,
): Promise<
  Array<{
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    plan?: "free" | "starter" | "professional" | null;
  }>
> {
  // Ownership and membership reads are independent; keep their merge order below.
  const [owned, memberRows] = await Promise.all([
    db
      .select({
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        logo: workspace.logo,
        plan: workspace.plan,
      })
      .from(workspace)
      .where(eq(workspace.ownerId, userId)),
    db
      .select({
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        logo: workspace.logo,
        plan: workspace.plan,
      })
      .from(workspaceMember)
      .innerJoin(workspace, eq(workspaceMember.workspaceId, workspace.id))
      .where(
        and(
          eq(workspaceMember.userId, userId),
          eq(workspaceMember.isActive, true),
        ),
      ),
  ]);

  const map = new Map<
    string,
    {
      id: string;
      name: string;
      slug: string;
      logo?: string | null;
      plan?: "free" | "starter" | "professional" | null;
    }
  >();
  for (const w of owned.concat(memberRows)) map.set(w.id, w);

  return Promise.all(
    Array.from(map.values()).map(async (workspaceSummary) => ({
      ...workspaceSummary,
      plan: await getEffectiveWorkspacePlan(workspaceSummary.id),
    })),
  );
}

/** Filtered feedback posts; publicOnly returns only publicly viewable posts. */
export async function getWorkspacePosts(
  slug: string,
  opts?: {
    statuses?: string[];
    boardSlugs?: string[];
    tagSlugs?: string[];
    order?: "newest" | "oldest" | "likes";
    search?: string;
    limit?: number;
    offset?: number;
    // When true, only include published posts from public boards.
    // Used for public-facing subdomain pages so that private, draft,
    // pending, spam, and archived posts are fully hidden.
    publicOnly?: boolean;
    includeReportCounts?: boolean;
    authorIds?: string[];
    /** Keep each status together, so a grouped list fills one group at a time. */
    groupByStatus?: boolean;
  },
): Promise<RequestItemRow[]> {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return [];

  const { matchStatuses, boardSlugs, tagSlugs, search, publicOnly, authorIds } =
    normalizePostFilters(opts);
  const order = resolvePostOrder(opts?.order);
  const lim = Math.min(Math.max(Number(opts?.limit ?? 50), 1), 5000);
  const off = Math.max(Number(opts?.offset ?? 0), 0);
  const includeReportCounts = Boolean(opts?.includeReportCounts);

  const tagPostIds =
    tagSlugs.length > 0
      ? await resolveTagPostIds(ws.id, tagSlugs, publicOnly)
      : null;
  if (tagPostIds && tagPostIds.length === 0) {
    return [];
  }

  const filters = buildPostFilters({
    workspaceId: ws.id,
    matchStatuses,
    boardSlugs,
    tagPostIds,
    search,
    publicOnly,
    authorIds,
    includePrivate: !publicOnly && (await canViewPrivatePosts(ws.id, ws.ownerId)),
  });

  const rows = await db
    .select({
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content,
      image: post.image,
      commentCount: post.commentCount,
      upvotes: post.upvotes,
      roadmapStatus: post.roadmapStatus,
      publishedAt: post.publishedAt,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      snoozedUntil: post.snoozedUntil,
      boardSlug: board.slug,
      boardName: board.name,
      authorImage: sql<
        string | null
      >`coalesce(${widgetUser.image}, ${user.image})`,
      authorName: sql<
        string | null
      >`coalesce(${widgetUser.name}, ${user.name})`,
      isAnonymous: post.isAnonymous,
      authorId: post.authorId,
      isPinned: post.isPinned,
      isLocked: post.isLocked,
      isFeatured: post.isFeatured,
      isPrivate: post.isPrivate,
      metadata: post.metadata,
      role: workspaceMember.role,
      ...(includeReportCounts
        ? {
            reportCount: sql<number>`(SELECT count(*) FROM ${postReport} WHERE ${postReport.postId} = ${post.id})`,
          }
        : {}),
    })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .leftJoin(user, eq(post.authorId, user.id))
    .leftJoin(widgetUser, eq(post.widgetUserId, widgetUser.id))
    .leftJoin(
      workspaceMember,
      and(
        eq(workspaceMember.userId, post.authorId),
        eq(workspaceMember.workspaceId, ws.id),
      ),
    )
    .where(and(...filters))
    .orderBy(
      ...(opts?.groupByStatus ? [asc(postGroupRank)] : []),
      desc(post.isPinned),
      order,
      desc(post.id),
    )
    .limit(lim)
    .offset(off);

  // Fetch tags for these posts
  type TagData = {
    id: string;
    name: string;
    color: string | null;
    slug: string;
  };
  const tagsByPostId: Record<string, TagData[]> = {};
  if (rows.length > 0) {
    const postIds = rows.map((r) => r.id);
    const tagRows = await db
      .select({
        postId: postTag.postId,
        id: tag.id,
        name: tag.name,
        color: tag.color,
        slug: tag.slug,
      })
      .from(postTag)
      .innerJoin(tag, eq(postTag.tagId, tag.id))
      .where(inArray(postTag.postId, postIds));

    for (const tr of tagRows) {
      const list = tagsByPostId[tr.postId] || [];
      list.push({
        id: String(tr.id),
        name: String(tr.name),
        color: tr.color,
        slug: String(tr.slug),
      });
      tagsByPostId[tr.postId] = list;
    }
  }

  const withAvatars: RequestItemRow[] = rows.map((r) => ({
    ...r,
    metadata: publicOnly ? { attachments: r.metadata?.attachments } : r.metadata,
    isOwner: r.authorId === ws.ownerId,
    isFeatul: r.authorId === "featul-founder",
    isOnboarding: isOnboardingPost(
      r.metadata as Record<string, unknown> | null,
    ),
    onboardingKind: getOnboardingPostKind(
      r.metadata as Record<string, unknown> | null,
    ),
    authorImage: resolvePostAuthorImage({
      isAnonymous: Boolean(r.isAnonymous),
      authorImage: r.authorImage,
      fallbackSeed: String(r.id || r.slug),
      fingerprint: (r.metadata as Record<string, unknown>)?.fingerprint as
        | string
        | undefined,
    }),
    tags: tagsByPostId[r.id] || [],
    reportCount: "reportCount" in r ? Number(r.reportCount) : 0,
  }));

  return withAvatars;
}

/** Count matching getWorkspacePosts filters. */
export async function getWorkspacePostsCount(
  slug: string,
  opts?: {
    statuses?: string[];
    boardSlugs?: string[];
    tagSlugs?: string[];
    search?: string;
    authorIds?: string[];
    // When true, only count published posts from public boards.
    // Used for public-facing subdomain pages so that counts match the
    // posts that can actually be opened on the public site.
    publicOnly?: boolean;
  },
) {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return 0;

  const { matchStatuses, boardSlugs, tagSlugs, search, publicOnly, authorIds } =
    normalizePostFilters(opts);

  const tagPostIds =
    tagSlugs.length > 0
      ? await resolveTagPostIds(ws.id, tagSlugs, publicOnly)
      : null;
  if (tagPostIds && tagPostIds.length === 0) {
    return 0;
  }

  const filters = buildPostFilters({
    workspaceId: ws.id,
    matchStatuses,
    boardSlugs,
    tagPostIds,
    search,
    publicOnly,
    authorIds,
    includePrivate: !publicOnly && (await canViewPrivatePosts(ws.id, ws.ownerId)),
  });

  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(...filters))
    .limit(1);

  return Number(row?.count || 0);
}
/** `getWorkspacePostsCount` split by status group, for the list's group headers. */
export async function getWorkspacePostStatusTotals(
  slug: string,
  opts?: {
    statuses?: string[];
    boardSlugs?: string[];
    tagSlugs?: string[];
    search?: string;
    authorIds?: string[];
  },
): Promise<Record<string, number>> {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return {};

  const { matchStatuses, boardSlugs, tagSlugs, search, publicOnly, authorIds } =
    normalizePostFilters(opts);

  const tagPostIds =
    tagSlugs.length > 0
      ? await resolveTagPostIds(ws.id, tagSlugs, publicOnly)
      : null;
  if (tagPostIds && tagPostIds.length === 0) return {};

  const filters = buildPostFilters({
    workspaceId: ws.id,
    matchStatuses,
    boardSlugs,
    tagPostIds,
    search,
    publicOnly,
    authorIds,
    includePrivate: await canViewPrivatePosts(ws.id, ws.ownerId),
  });

  const rows = await db
    .select({ status: postGroupStatus, count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(...filters))
    .groupBy(postGroupStatus);

  return Object.fromEntries(rows.map((row) => [row.status, Number(row.count)]));
}

/** Help center visibility, so the sidebar section is right on first paint. */
export async function getWorkspaceHelpSettings(slug: string) {
  const ws = await getWorkspaceBySlug(slug);
  return ws ? getHelpSettings(db, ws.id) : undefined;
}
/** Per-status counts plus stale, low-traction, and snoozed, excluding the other bucket. */
export async function getWorkspaceStatusCounts(
  slug: string,
): Promise<Record<string, number>> {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return {};
  const visible = (await canViewPrivatePosts(ws.id, ws.ownerId))
    ? undefined
    : eq(post.isPrivate, false);

  const rows = await db
    .select({ status: post.roadmapStatus, count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isSystem, false),
        visible,
        buildNotActivelySnoozedCondition(),
      ),
    )
    .groupBy(post.roadmapStatus);

  const counts: Record<string, number> = {};
  for (const r of rows) {
    const s = normalizeStatus(String(r.status));
    counts[s] = (counts[s] || 0) + Number(r.count);
  }
  for (const key of [
    "planned",
    "progress",
    "review",
    "completed",
    "pending",
    "closed",
    STALE_STATUS_KEY,
    LOW_INTERACTION_STATUS_KEY,
    SNOOZED_STATUS_KEY,
  ]) {
    if (typeof counts[key] !== "number") counts[key] = 0;
  }

  const [staleRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isSystem, false),
        visible,
        buildNotActivelySnoozedCondition(),
        buildStalePostCondition(),
      ),
    );
  counts[STALE_STATUS_KEY] = Number(staleRow?.count || 0);

  const [lowInteractionRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isSystem, false),
        visible,
        buildNotActivelySnoozedCondition(),
        buildLowInteractionPostCondition(),
      ),
    );
  counts[LOW_INTERACTION_STATUS_KEY] = Number(lowInteractionRow?.count || 0);

  const [snoozedRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isSystem, false),
        visible,
        buildActiveSnoozeCondition(),
      ),
    );
  counts[SNOOZED_STATUS_KEY] = Number(snoozedRow?.count || 0);

  return counts;
}

/** Public non-system boards for the workspace sidebar. */
export async function getWorkspaceBoards(
  slug: string,
): Promise<
  Array<{
    id: string;
    name: string;
    slug: string;
    postCount: number;
    hidePublicMemberIdentity?: boolean;
  }>
> {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return [];
  const rows = await db
    .select({
      id: board.id,
      name: board.name,
      slug: board.slug,
      hidePublicMemberIdentity: board.hidePublicMemberIdentity,
      postCount: sql<number>`count(${post.id})`,
    })
    .from(board)
    .leftJoin(
      post,
      and(eq(post.boardId, board.id), eq(post.status, "published"), eq(post.isPrivate, false)),
    )
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isSystem, false),
        // Only include public boards in the public workspace feed.
        // Private boards should never appear on the public sidebar,
        // even briefly on initial page load.
        eq(board.isPublic, true), eq(board.isVisible, true), eq(board.isActive, true),
      ),
    )
    .orderBy(asc(board.name))
    .groupBy(board.id);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    postCount: Number(r.postCount || 0),
    hidePublicMemberIdentity: Boolean(r.hidePublicMemberIdentity),
  }));
}

/** Planned public posts when the roadmap board is visible. */
export async function getPlannedRoadmapPosts(
  slug: string,
  opts?: {
    limit?: number;
    offset?: number;
    order?: "newest" | "oldest";
    search?: string;
  },
) {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return [];

  const [rb] = await db
    .select({
      isVisible: board.isVisible,
      isPublic: board.isPublic,
    })
    .from(board)
    .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "roadmap")))
    .limit(1);

  if (!rb?.isVisible || !rb?.isPublic) return [];

  const limit = opts?.limit;
  const offset = opts?.offset;
  const order = opts?.order;
  const search = (opts?.search || "").trim();
  return getWorkspacePosts(slug, {
    statuses: ["planned"],
    limit,
    offset,
    order,
    search: search || undefined,
    publicOnly: true,
  });
}
/** Public posts in one roadmap column when the roadmap board is visible. */
export async function getRoadmapColumnPosts(
  slug: string,
  status: "planned" | "progress" | "completed",
  opts?: { limit?: number; search?: string },
) {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return [];

  const [rb] = await db
    .select({ isVisible: board.isVisible, isPublic: board.isPublic })
    .from(board)
    .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "roadmap")))
    .limit(1);
  if (!rb?.isVisible || !rb?.isPublic) return [];

  const search = (opts?.search || "").trim();
  return getWorkspacePosts(slug, {
    statuses: [status],
    limit: opts?.limit ?? 30,
    order: "likes",
    search: search || undefined,
    publicOnly: true,
  });
}

/** Non-system board by workspace and board slug. */
export async function getBoardByWorkspaceSlug(
  slug: string,
  boardSlug: string,
): Promise<{ name: string; slug: string } | null> {
  const workspaceId = await getWorkspaceIdBySlug(slug);
  if (!workspaceId) return null;
  const [b] = await db
    .select({ name: board.name, slug: board.slug })
    .from(board)
    .where(
      and(
        eq(board.workspaceId, workspaceId),
        eq(board.isSystem, false),
        eq(board.slug, boardSlug),
      ),
    )
    .limit(1);
  return b || null;
}

/** Aggregates settings-page initial data in one round of queries. */
export async function getSettingsInitialData(
  slug: string,
  meId?: string,
  section?: string,
): Promise<{
  initialPlan?: string;
  initialWorkspaceId?: string;
  initialWorkspaceOwnerId?: string;
  initialTrialEligible?: boolean;
  initialBillingUsage?: BillingUsage;
  initialBillingSubscription?: {
    id: string;
    plan: string;
    status: string;
    stripeSubscriptionId?: string | null;
    billingInterval?: string | null;
    periodEnd?: string | null;
    cancelAtPeriodEnd?: boolean | null;
    trialEnd?: string | null;
  } | null;
  initialWorkspaceName?: string;
  initialTimezone?: string;
  initialTeam?: { members: Member[]; invites: Invite[]; meId: string | null };
  initialChangelogVisible?: boolean;
  initialChangelogTags?: ChangelogTag[];
  initialHidePoweredBy?: boolean;
  initialBrandingConfig?: BrandingConfig | null;
  initialDomainInfo?: DomainInfo;
  initialDefaultDomain?: string;
  initialFeedbackBoards?: FeedbackBoardSettings[];
  initialFeedbackTags?: FeedbackTag[];
  initialIntegrations?: Integration[];
  initialImportCounts?: ImportCounts;
}> {
  const ws = await getWorkspaceBySlugRecord(slug);
  if (!ws?.id) return {};

  const needs = (...sections: string[]) => !section || sections.includes(section);
  // Refresh billing before reading the subscription details used by settings.
  const verifiedPlan = await getEffectiveWorkspacePlan(ws.id);

  const feedbackBoardSelect = {
    id: board.id,
    name: board.name,
    slug: board.slug,
    isPublic: board.isPublic,
    isVisible: board.isVisible,
    isActive: board.isActive,
    allowAnonymous: board.allowAnonymous,
    allowComments: board.allowComments,
    hidePublicMemberIdentity: board.hidePublicMemberIdentity,
    sortOrder: board.sortOrder,
    postCount: sql<number>`count(${post.id})`,
  };

  const [
    changelogRows,
    brandingRows,
    members,
    invites,
    domainRows,
    feedbackBoardsNonSystem,
    feedbackRoadmap,
    feedbackTagsRows,
    integrationsRows,
    billingSubscriptions,
    billingUsage,
    effectivePlan,
    branding,
    sourceRows,
  ] = await Promise.all([
    needs("changelog") ? db
      .select({
        isVisible: board.isVisible,
        isPublic: board.isPublic,
        changelogTags: board.changelogTags,
      })
      .from(board)
      .where(
        and(eq(board.workspaceId, ws.id), eq(board.systemType, "changelog")),
      )
      .limit(1) : Promise.resolve([]),
    needs("branding") ? db
      .select({ hidePoweredBy: brandingConfig.hidePoweredBy })
      .from(brandingConfig)
      .where(eq(brandingConfig.workspaceId, ws.id))
      .limit(1) : Promise.resolve([]),
    needs("team") ? db
      .select({
        userId: workspaceMember.userId,
        role: workspaceMember.role,
        joinedAt: workspaceMember.joinedAt,
        isActive: workspaceMember.isActive,
        name: user.name,
        email: user.email,
        image: user.image,
      })
      .from(workspaceMember)
      .innerJoin(user, eq(user.id, workspaceMember.userId))
      .where(eq(workspaceMember.workspaceId, ws.id)) : Promise.resolve([]),
    needs("team") ? db
      .select({
        id: workspaceInvite.id,
        email: workspaceInvite.email,
        role: workspaceInvite.role,
        invitedBy: workspaceInvite.invitedBy,
        expiresAt: workspaceInvite.expiresAt,
        acceptedAt: workspaceInvite.acceptedAt,
        createdAt: workspaceInvite.createdAt,
      })
      .from(workspaceInvite)
      .where(eq(workspaceInvite.workspaceId, ws.id)) : Promise.resolve([]),
    needs("domain", "changelog") ? db
      .select({
        id: workspaceDomain.id,
        host: workspaceDomain.host,
        cnameName: workspaceDomain.cnameName,
        cnameTarget: workspaceDomain.cnameTarget,
        txtName: workspaceDomain.txtName,
        txtValue: workspaceDomain.txtValue,
        status: workspaceDomain.status,
      })
      .from(workspaceDomain)
      .where(eq(workspaceDomain.workspaceId, ws.id))
      .limit(1) : Promise.resolve([]),
    needs("feedback", "board") ? db
      .select(feedbackBoardSelect)
      .from(board)
      .leftJoin(post, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, ws.id), eq(board.isSystem, false)))
      .groupBy(board.id)
      .orderBy(asc(board.sortOrder), asc(board.createdAt)) : Promise.resolve([]),
    needs("feedback", "board") ? db
      .select(feedbackBoardSelect)
      .from(board)
      .leftJoin(post, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "roadmap")))
      .groupBy(board.id)
      .orderBy(asc(board.sortOrder), asc(board.createdAt)) : Promise.resolve([]),
    needs("feedback") ? db
      .select({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        color: tag.color,
        count: sql<number>`count(${board.id})`,
      })
      .from(tag)
      .leftJoin(postTag, eq(postTag.tagId, tag.id))
      .leftJoin(post, eq(postTag.postId, post.id))
      .leftJoin(
        board,
        and(
          eq(post.boardId, board.id),
          eq(board.workspaceId, ws.id),
          eq(board.isSystem, false),
        ),
      )
      .where(eq(tag.workspaceId, ws.id))
      .groupBy(tag.id, tag.name, tag.slug, tag.color) : Promise.resolve([]),
    needs("integrations") ? db
      .select({
        id: workspaceIntegration.id,
        type: workspaceIntegration.type,
        isActive: workspaceIntegration.isActive,
        lastTriggeredAt: workspaceIntegration.lastTriggeredAt,
        createdAt: workspaceIntegration.createdAt,
      })
      .from(workspaceIntegration)
      .where(eq(workspaceIntegration.workspaceId, ws.id)) : Promise.resolve([]),
    needs("billing") ? db
      .select({
        id: subscription.id,
        plan: subscription.plan,
        status: subscription.status,
        stripeSubscriptionId: subscription.stripeSubscriptionId,
        billingInterval: subscription.billingInterval,
        periodEnd: subscription.periodEnd,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        trialStart: subscription.trialStart,
        trialEnd: subscription.trialEnd,
      })
      .from(subscription)
      .where(eq(subscription.referenceId, ws.id))
      .orderBy(sql`case when ${subscription.plan} = ${verifiedPlan} then 0 else 1 end`, desc(subscription.createdAt))
      : Promise.resolve([]),
    needs("billing") ? getBillingUsage(ws.id) : Promise.resolve(undefined),
    Promise.resolve(verifiedPlan),
    needs("branding") ? getBrandingBySlug(slug) : Promise.resolve(null),
    // Requests per place they came from: the Data section shows which imports ran.
    needs("data") ? db
      .select({ source: post.source, count: sql<number>`count(*)` })
      .from(post)
      .innerJoin(board, eq(post.boardId, board.id))
      .where(eq(board.workspaceId, ws.id))
      .groupBy(post.source) : Promise.resolve([]),
  ]);

  const b = changelogRows[0];
  const br = brandingRows[0];
  const d = domainRows[0];
  const feedbackBoards = [...feedbackRoadmap, ...feedbackBoardsNonSystem];
  const activeBillingSubscription = billingSubscriptions.filter((row) =>
    row.status !== null && row.status !== "canceled" && row.status !== "incomplete_expired",
  );

  return {
    initialPlan: effectivePlan,
    initialBillingUsage: billingUsage,
    initialWorkspaceId: ws.id,
    initialWorkspaceOwnerId: ws.ownerId,
    initialTrialEligible: needs("billing") && isWorkspaceTrialEligible(billingSubscriptions)
      && await isAccountTrialEligible(ws.ownerId).catch(() => false),
    initialBillingSubscription: activeBillingSubscription[0]
      ? {
          id: activeBillingSubscription[0].id,
          plan: String(activeBillingSubscription[0].plan || ""),
          status: String(activeBillingSubscription[0].status || ""),
          stripeSubscriptionId:
            activeBillingSubscription[0].stripeSubscriptionId ?? null,
          billingInterval: activeBillingSubscription[0].billingInterval ?? null,
          periodEnd: activeBillingSubscription[0].periodEnd
            ? activeBillingSubscription[0].periodEnd.toISOString()
            : null,
          cancelAtPeriodEnd:
            activeBillingSubscription[0].cancelAtPeriodEnd ?? null,
          trialEnd: activeBillingSubscription[0].trialEnd
            ? activeBillingSubscription[0].trialEnd.toISOString()
            : null,
        }
      : null,
    initialWorkspaceName: String(ws?.name || ""),
    initialTimezone: String(ws?.timezone || "UTC"),
    initialTeam: {
      members: members.map((m) => ({
        userId: m.userId,
        role: m.role,
        isOwner: String(ws?.ownerId || "") === String(m?.userId || ""),
        joinedAt: m.joinedAt ? m.joinedAt.toISOString() : undefined,
        isActive: m.isActive ?? undefined,
        name: m.name ?? undefined,
        email: m.email ?? undefined,
        image: m.image ?? undefined,
      })),
      invites: invites.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        invitedBy: inv.invitedBy,
        expiresAt: inv.expiresAt.toISOString(),
        acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
        createdAt: inv.createdAt.toISOString(),
      })),
      meId: meId || null,
    },
    initialChangelogVisible: Boolean(b?.isVisible),
    initialChangelogTags: Array.isArray(b?.changelogTags)
      ? (b.changelogTags as ChangelogTag[])
      : [],
    initialHidePoweredBy: Boolean(br?.hidePoweredBy),
    initialBrandingConfig: branding ? {
      logoUrl: ws?.logo || undefined,
      primaryColor: branding.primary,
      theme: branding.theme,
      layoutStyle: branding.layoutStyle,
      sidebarPosition: branding.sidebarPosition,
      hidePoweredBy: branding.hidePoweredBy,
    } : undefined,
    initialDomainInfo: d || null,
    initialDefaultDomain: String(ws?.domain || ""),
    initialFeedbackBoards: feedbackBoards.map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      isPublic: Boolean(b.isPublic),
      isVisible: Boolean(b.isVisible),
      isActive: Boolean(b.isActive),
      allowAnonymous: Boolean(b.allowAnonymous),
      allowComments: Boolean(b.allowComments),
      hidePublicMemberIdentity: Boolean(b.hidePublicMemberIdentity),
      sortOrder: Number(b.sortOrder || 0),
      postCount: Number(b.postCount || 0),
    })),
    initialFeedbackTags: feedbackTagsRows.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      postCount: Number(t.count || 0),
    })),
    initialIntegrations: integrationsRows.map((i) => ({
      id: i.id,
      type: i.type,
      isActive: Boolean(i.isActive),
      lastTriggeredAt: i.lastTriggeredAt,
      createdAt: i.createdAt,
    })),
    initialImportCounts: needs("data") ? toImportCounts(sourceRows) : undefined,
  };
}

export type ImportSource = "csv" | "canny" | "nolt" | "productboard";

/** How many requests the workspace holds, and how many came in from each import source. */
export type ImportCounts = { total: number; bySource: Partial<Record<ImportSource, number>> };

const IMPORT_SOURCES: readonly ImportSource[] = ["csv", "canny", "nolt", "productboard"];

function toImportCounts(rows: { source: string | null; count: number }[]): ImportCounts {
  const counts: ImportCounts = { total: 0, bySource: {} };
  for (const row of rows) {
    const count = Number(row.count || 0);
    counts.total += count;
    const source = IMPORT_SOURCES.find((s) => s === row.source);
    if (source) counts.bySource[source] = count;
  }
  return counts;
}

/** Prev/next post in the current filtered list order. */
export async function getPostNavigation(
  slug: string,
  currentPostId: string,
  opts?: {
    statuses?: string[];
    boardSlugs?: string[];
    tagSlugs?: string[];
    order?: "newest" | "oldest" | "likes";
    search?: string;
    authorIds?: string[];
  },
) {
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return { prev: null, next: null };

  const { matchStatuses, boardSlugs, tagSlugs, search, authorIds } =
    normalizePostFilters(opts);
  const order = resolvePostOrder(opts?.order);

  const tagPostIds =
    tagSlugs.length > 0
      ? await resolveTagPostIds(ws.id, tagSlugs, false)
      : null;
  if (tagPostIds && tagPostIds.length === 0) {
    return { prev: null, next: null };
  }

  const filters = buildPostFilters({
    workspaceId: ws.id,
    matchStatuses,
    boardSlugs,
    tagPostIds,
    search,
    publicOnly: false,
    authorIds,
    includePrivate: await canViewPrivatePosts(ws.id, ws.ownerId),
  });

  const rows = await db
    .select({
      id: post.id,
      title: post.title,
      slug: post.slug,
    })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(...filters))
    // Step through status groups as the grouped list shows them.
    .orderBy(asc(postGroupRank), desc(post.isPinned), order, desc(post.id));

  const idx = rows.findIndex((p) => p.id === currentPostId);
  if (idx === -1) return { prev: null, next: null };

  return {
    prev: idx > 0 ? rows[idx - 1] : null,
    next: idx < rows.length - 1 ? rows[idx + 1] : null,
  };
}

/**
 * Active members with the owner first if missing, as the team API returns them,
 * so the dashboard can seed its member list on the server and show faces on the first paint.
 * Callers must have checked the viewer belongs to the workspace.
 */
export async function listWorkspaceMembersForSeed(slug: string): Promise<Member[]> {
  const [ws] = await db
    .select({ id: workspace.id, ownerId: workspace.ownerId })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1);
  if (!ws) return [];
  const [rows, [owner]] = await Promise.all([
    db
      .select({
        userId: workspaceMember.userId,
        role: workspaceMember.role,
        joinedAt: workspaceMember.joinedAt,
        isActive: workspaceMember.isActive,
        name: user.name,
        email: user.email,
        image: user.image,
      })
      .from(workspaceMember)
      .innerJoin(user, eq(workspaceMember.userId, user.id))
      .where(and(eq(workspaceMember.workspaceId, ws.id), eq(workspaceMember.isActive, true))),
    db
      .select({ name: user.name, email: user.email, image: user.image })
      .from(user)
      .where(eq(user.id, ws.ownerId))
      .limit(1),
  ]);

  const members: Member[] = rows.map((row) => ({
    userId: row.userId,
    role: row.role as Member["role"],
    isOwner: row.userId === ws.ownerId,
    joinedAt: row.joinedAt ? row.joinedAt.toISOString() : undefined,
    isActive: row.isActive ?? undefined,
    name: row.name ?? undefined,
    email: row.email ?? undefined,
    image: row.image ?? undefined,
  }));
  if (owner && !members.some((member) => member.userId === ws.ownerId)) {
    members.unshift({
      userId: ws.ownerId,
      role: "admin",
      isOwner: true,
      isActive: true,
      name: owner.name ?? undefined,
      email: owner.email ?? undefined,
      image: owner.image ?? undefined,
    });
  }
  return members;
}
