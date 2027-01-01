import { normalizeRoadmapStatus } from "@/lib/roadmap";
import type { SortOrder } from "@/types/sort";
import type { RequestItemData } from "@/types/request";

const dateOf = (item: RequestItemData) => new Date(item.publishedAt ?? item.createdAt).getTime();

/** The server's order within a status group once pins are set aside: the list's sort, then newest id. */
function compareBy(order: SortOrder) {
  return (a: RequestItemData, b: RequestItemData) => {
    const diff = order === "likes" ? b.upvotes - a.upvotes : order === "oldest" ? dateOf(a) - dateOf(b) : dateOf(b) - dateOf(a);
    return diff || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
  };
}

/**
 * Moves a request that was just pinned or unpinned to where the server would list it:
 * pinned rows lead their status group, and each part keeps the list's sort.
 * Every other row keeps its place.
 */
export function placeAfterPin(items: RequestItemData[], postId: string, isPinned: boolean, order: SortOrder) {
  const from = items.findIndex((item) => item.id === postId);
  const current = items[from];
  if (!current) return items;
  const moved = { ...current, isPinned };
  const rest = items.filter((item) => item.id !== postId);
  const status = normalizeRoadmapStatus(moved.roadmapStatus);
  const compare = compareBy(order);
  const before = (other: RequestItemData) => {
    if (normalizeRoadmapStatus(other.roadmapStatus) !== status) return false;
    if (Boolean(other.isPinned) !== isPinned) return !isPinned;
    return compare(other, moved) < 0;
  };
  // The first row of the same group that should come after it; otherwise right after the group's last row.
  let at = rest.findIndex((other) => normalizeRoadmapStatus(other.roadmapStatus) === status && !before(other));
  if (at < 0) {
    let last = -1;
    rest.forEach((other, index) => {
      if (normalizeRoadmapStatus(other.roadmapStatus) === status) last = index;
    });
    at = last < 0 ? rest.length : last + 1;
  }
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}
