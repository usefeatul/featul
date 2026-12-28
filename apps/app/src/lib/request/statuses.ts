/** Statuses shown by default in workspace request lists. Settled requests remain available through filters. */
export const DEFAULT_REQUEST_STATUSES = [
  "pending",
  "review",
  "planned",
  "progress",
] as const

/** Group order in the dashboard list, matching the sidebar. */
export const REQUEST_GROUP_ORDER = [
  "pending",
  "review",
  "planned",
  "progress",
  "completed",
  "closed",
] as const

export type RequestGroupStatus = (typeof REQUEST_GROUP_ORDER)[number]
