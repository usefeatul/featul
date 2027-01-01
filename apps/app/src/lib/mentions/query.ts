import { client } from "@featul/api/client"
import type { NotificationItem } from "@/components/subdomain/NotificationsPanel"

/** The inbox, or what was archived from it. */
export type MentionsView = "inbox" | "archived"

/**
 * React Query keys for mention notifications. Each workspace has its own inbox, so every key
 * carries the workspace; `all` still reaches every workspace's cache.
 */
export const mentionsQueryKeys = {
  all: ["mentions"] as const,
  workspace: (slug: string) => ["mentions", slug] as const,
  count: (slug: string) => ["mentions", slug, "count"] as const,
  list: (slug: string) => ["mentions", slug, "list"] as const,
  view: (slug: string, view: MentionsView) => ["mentions", slug, "list", view] as const,
}

/** Unwraps jstack `{ json }` envelopes from mention APIs. */
function unwrapPayload<T extends Record<string, unknown>>(raw: unknown): T | null {
  if (!raw || typeof raw !== "object") return null
  if ("json" in raw && raw.json && typeof raw.json === "object") {
    return raw.json as T
  }
  return raw as T
}

/** Unread mentions for the current user in one workspace. */
export async function fetchMentionsUnreadCount(workspaceSlug: string): Promise<number> {
  const res = await client.comment.mentionsCount.$get({ workspaceSlug })
  const raw = await res.json().catch(() => null)
  const payload = unwrapPayload<{ unread?: number }>(raw)
  return Number(payload?.unread ?? 0)
}

/** The current user's mentions in one workspace. */
export async function fetchMentionsList(
  workspaceSlug: string,
  view: MentionsView = "inbox",
): Promise<NotificationItem[]> {
  const res = await client.comment.mentionsList.$get(
    view === "inbox" ? { workspaceSlug } : { workspaceSlug, view },
  )
  const raw = await res.json().catch(() => null)
  const payload = unwrapPayload<{ notifications?: NotificationItem[] }>(raw)
  return Array.isArray(payload?.notifications) ? payload.notifications : []
}
