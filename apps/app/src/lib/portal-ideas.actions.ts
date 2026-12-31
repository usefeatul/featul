"use server";

import { getWorkspacePosts, getWorkspacePostsCount } from "@/lib/workspace";
import { readHasVotedForPost } from "@/lib/vote.server";
import { toRequestItemData } from "@/lib/request/item";
import { withPublicVoters } from "@/lib/request/public-voters";
import { parseRoadmapStatusFilter } from "@/utils/subdomain/status";
import type { RequestItemData } from "@/types/request";

/** The portal list loads this many ideas at a time, as its pages do. */
const PORTAL_IDEAS_PAGE = 20;

const ORDERS = new Set(["likes", "newest", "oldest"]);

/**
 * One more page of a portal's public ideas, for the phone list's infinite scroll.
 * Reads the same way the feedback pages do, so it only ever sees public, published posts.
 */
export async function loadPortalIdeas(input: {
  workspaceSlug: string;
  page: number;
  board?: string;
  order?: string;
  search?: string;
  status?: string;
}): Promise<RequestItemData[]> {
  const workspaceSlug = typeof input?.workspaceSlug === "string" ? input.workspaceSlug : "";
  if (!workspaceSlug || workspaceSlug.length > 100) return [];
  const page = Math.min(Math.max(Math.floor(Number(input.page) || 1), 1), 500);
  const board = typeof input.board === "string" && input.board.length <= 200 ? input.board : undefined;
  const order = (ORDERS.has(String(input.order)) ? input.order : "likes") as "likes" | "newest" | "oldest";
  const search = typeof input.search === "string" ? input.search.trim().slice(0, 200) : "";
  const statuses = parseRoadmapStatusFilter(typeof input.status === "string" ? input.status : undefined);

  const rows = await getWorkspacePosts(workspaceSlug, {
    statuses,
    order,
    limit: PORTAL_IDEAS_PAGE,
    offset: (page - 1) * PORTAL_IDEAS_PAGE,
    boardSlugs: search ? undefined : board ? [board] : undefined,
    search: search || undefined,
    publicOnly: true,
  });

  return withPublicVoters(
    await Promise.all(
      rows.map(async (r) => toRequestItemData({ ...r, hasVoted: await readHasVotedForPost(r.id) })),
    ),
  );
}

/** Ideas found for a search on a phone, how many there are, and, when a status filter hides
 * them all, how many the other statuses hold. */
export type PortalIdeaSearch = { items: RequestItemData[]; total: number; elsewhere: number | null };

/**
 * The phone search sheet's live results: the most voted public ideas that match, across every
 * board (as the list's search is), within one status when one is chosen.
 */
export async function searchPortalIdeas(input: {
  workspaceSlug: string;
  search: string;
  status?: string;
}): Promise<PortalIdeaSearch> {
  const empty: PortalIdeaSearch = { items: [], total: 0, elsewhere: null };
  const workspaceSlug = typeof input?.workspaceSlug === "string" ? input.workspaceSlug : "";
  const search = typeof input?.search === "string" ? input.search.trim().slice(0, 200) : "";
  if (!workspaceSlug || workspaceSlug.length > 100 || !search) return empty;
  const statuses = parseRoadmapStatusFilter(typeof input.status === "string" ? input.status : undefined);

  const [rows, total] = await Promise.all([
    getWorkspacePosts(workspaceSlug, { statuses, order: "likes", limit: PORTAL_IDEAS_PAGE, search, publicOnly: true }),
    getWorkspacePostsCount(workspaceSlug, { statuses, search, publicOnly: true }),
  ]);
  const elsewhere =
    total === 0 && statuses.length > 0 ? await getWorkspacePostsCount(workspaceSlug, { search, publicOnly: true }) : null;

  const items = await withPublicVoters(
    await Promise.all(rows.map(async (r) => toRequestItemData({ ...r, hasVoted: await readHasVotedForPost(r.id) }))),
  );
  return { items, total, elsewhere };
}
