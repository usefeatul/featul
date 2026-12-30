import { client } from "@featul/api/client";
import type { MemberActivitySlot } from "@featul/api/member/load";
import { safeJson } from "@/lib/api/response";
import type { PaginatedActivity } from "@/types/activity";
import type { Invite, Member } from "@/types/team";
import {
  EMPTY_MEMBER_STATS,
  type MemberActivityCategory,
  type MemberStats,
  type MemberTopPost,
  type WorkspaceViewer,
} from "@/lib/team";

type MembersResponse = {
  members?: Member[];
};

type ViewerResponse = {
  role?: WorkspaceViewer["role"];
  isOwner?: boolean;
};

type MemberStatsResponse = {
  stats?: MemberStats;
  topPosts?: MemberTopPost[];
};

export { teamQueryKeys } from "@/lib/team/keys";
export {
  EMPTY_MEMBER_STATS,
  type MemberActivityCategory,
  type MemberStats,
  type MemberTopPost,
  type WorkspaceViewer,
} from "@/lib/team";

/** Members of a workspace, or an empty list. */
export async function fetchWorkspaceMembers(slug: string): Promise<Member[]> {
  if (!slug) return [];
  const res = await client.team.membersByWorkspaceSlug.$get({ slug });
  const data = await safeJson<MembersResponse>(res);
  return Array.isArray(data?.members) ? data.members : [];
}

export type TeamDirectory = { members: Member[]; invites: Invite[]; meId: string | null };

/** Members and open invites. Throws, so a failed refresh keeps what is shown. */
export async function fetchTeamDirectory(slug: string): Promise<TeamDirectory> {
  const res = await client.team.membersByWorkspaceSlug.$get({ slug });
  if (!res.ok) throw new Error("Could not load the members");
  const data = await safeJson<Partial<TeamDirectory>>(res);
  return { members: data?.members ?? [], invites: data?.invites ?? [], meId: data?.meId ?? null };
}

/** Requests, comments and upvotes of every member. */
export async function fetchMemberCounts(slug: string): Promise<Record<string, MemberStats>> {
  const res = await client.member.countsByWorkspaceSlug.$get({ slug });
  if (!res.ok) throw new Error("Could not load the counts");
  const data = await safeJson<{ counts?: Record<string, MemberStats> }>(res);
  return data?.counts ?? {};
}

/** Current user's role and owner flag in the workspace. */
export async function fetchWorkspaceViewer(
  slug: string
): Promise<WorkspaceViewer | null> {
  if (!slug) return null;
  const res = await client.team.viewerByWorkspaceSlug.$get({ slug });
  if (!res.ok) return null;
  const data = await safeJson<ViewerResponse>(res);
  return {
    role: data?.role ?? null,
    isOwner: Boolean(data?.isOwner),
  };
}

/** Member contribution stats and top posts. */
export async function fetchMemberStats(
  slug: string,
  userId: string
): Promise<{ stats: MemberStats; topPosts: MemberTopPost[] }> {
  if (!slug || !userId) {
    return { stats: EMPTY_MEMBER_STATS, topPosts: [] };
  }
  const res = await client.member.statsByWorkspaceSlug.$get({ slug, userId });
  const data = await safeJson<MemberStatsResponse>(res);
  return {
    stats: data?.stats ?? EMPTY_MEMBER_STATS,
    topPosts: Array.isArray(data?.topPosts) ? data.topPosts : [],
  };
}

/** When a member acted, for the heatmap. */
export async function fetchMemberActivitySlots(slug: string, userId: string): Promise<MemberActivitySlot[]> {
  if (!slug || !userId) return [];
  const res = await client.member.activitySlotsByWorkspaceSlug.$get({ slug, userId });
  if (!res.ok) throw new Error("Could not load the activity");
  const data = await safeJson<{ slots?: MemberActivitySlot[] }>(res);
  return data?.slots ?? [];
}

/** Paginated member activity, optionally filtered by category/status. */
export async function fetchMemberActivity(
  slug: string,
  userId: string,
  cursor?: string,
  limit: number = 20,
  filters?: {
    categoryFilter?: MemberActivityCategory;
    statusFilter?: string;
  }
): Promise<PaginatedActivity> {
  if (!slug || !userId) {
    return { items: [], nextCursor: null };
  }
  const res = await client.member.activityByWorkspaceSlug.$get({
    slug,
    userId,
    limit,
    cursor,
    categoryFilter: filters?.categoryFilter ?? "all",
    ...(filters?.statusFilter && filters.statusFilter !== "all"
      ? { statusFilter: filters.statusFilter }
      : {}),
  });
  const data = await safeJson<PaginatedActivity>(res);
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    nextCursor: typeof data?.nextCursor === "string" ? data.nextCursor : null,
  };
}
