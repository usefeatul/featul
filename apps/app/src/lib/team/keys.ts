import type { MemberActivityCategory } from "@/lib/team"

/** React Query keys for team, viewer, and member activity. */
export const teamQueryKeys = {
  members: (slug: string) => ["members", slug] as const,
  /** Members and open invites together, as the members table and Settings read them. */
  directory: (slug: string) => ["team", slug] as const,
  memberCounts: (slug: string) => ["member-counts", slug] as const,
  viewer: (slug: string, userId: string | null) =>
    ["workspace-viewer", slug, userId] as const,
  memberStats: (slug: string, userId: string) =>
    ["member-stats", slug, userId] as const,
  memberActivitySlots: (slug: string, userId: string) =>
    ["member-activity-slots", slug, userId] as const,
  memberActivity: (
    slug: string,
    userId: string,
    categoryFilter: MemberActivityCategory,
    statusFilter: string,
  ) =>
    [
      "member-activity",
      slug,
      userId,
      categoryFilter,
      statusFilter,
    ] as const,
}
