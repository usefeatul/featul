import type { SortOrder } from "@/types/sort";

/** Canonical roadmap columns, in display order. */
export const ROADMAP_STATUSES = ["planned", "progress", "review", "completed", "pending", "closed"] as const

export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number]

/** Board column order, matching the sidebar request nav. Display only; persisted flags still use ROADMAP_STATUSES. */
export const ROADMAP_COLUMN_ORDER: readonly RoadmapStatus[] = ["pending", "review", "planned", "progress", "completed", "closed"]

const ROADMAP_STATUS_ALIASES: Record<string, RoadmapStatus> = {
  pending: "pending",
  review: "review",
  inreviewing: "review",
  planned: "planned",
  progress: "progress",
  inprogress: "progress",
  completed: "completed",
  closed: "closed",
}

/** Maps aliases like "in progress" onto a roadmap column. */
export function normalizeRoadmapStatus(value?: string | null, fallback: RoadmapStatus = "pending"): RoadmapStatus {
  const raw = (value || "").trim().toLowerCase()
  if (!raw) return fallback
  const normalized = raw.replace(/[\s-]+/g, "")
  return ROADMAP_STATUS_ALIASES[normalized] ?? fallback
}

/** Title-case; Progress/Review stay as product labels. */
export function statusLabel(s: string) {
  const t = s.toLowerCase()
  if (t === "progress") return "Progress"
  if (t === "review") return "Review"
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Packs collapse flags into a bitstring matching ROADMAP_STATUSES. */
export function encodeCollapsed(collapsed: Record<string, boolean>): string {
  return ROADMAP_STATUSES.map((s) => (collapsed[s as string] ? "1" : "0")).join("")
}

/** Buckets items into every roadmap column, including empty ones. */
export function groupItemsByStatus<T extends { roadmapStatus?: string | null }>(items: T[]) {
  const acc: Record<string, T[]> = {}
  for (const s of ROADMAP_STATUSES) acc[s as string] = []
  for (const it of items) {
    const key = normalizeRoadmapStatus(it.roadmapStatus)
    ;(acc[key] || (acc[key] = [])).push(it)
  }
  return acc
}

type SortableRoadmapItem = {
  upvotes: number
  publishedAt: string | null
  createdAt: string
  isPinned?: boolean
}

const dateOf = (item: SortableRoadmapItem) => new Date(item.publishedAt ?? item.createdAt).getTime()

/** Pinned requests first, as in the request list; then by upvotes or published/created date. */
export function sortRoadmapItems<T extends SortableRoadmapItem>(
  items: T[],
  order: SortOrder,
): T[] {
  const byOrder =
    order === "likes"
      ? (a: T, b: T) => b.upvotes - a.upvotes
      : order === "oldest"
        ? (a: T, b: T) => dateOf(a) - dateOf(b)
        : (a: T, b: T) => dateOf(b) - dateOf(a)
  return [...items].sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || byOrder(a, b))
}
