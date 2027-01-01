import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { safeJson } from "@/lib/api/response";

export type InboxRequest = {
  id: string;
  slug: string;
  title: string;
  status: string | null;
  upvotes: number;
  at: string | Date;
  by?: string | null;
};

export type InboxSection = { items: InboxRequest[]; total: number };

export type RequestInbox = {
  reply: InboxSection;
  review: InboxSection;
  fresh: number;
  announce: InboxSection;
  building: InboxSection;
  settled: number;
};

/**
 * Under the status counts' key, so whatever refreshes the counts (a status change, a new
 * request, a realtime event) refreshes the inbox too.
 */
export const requestInboxKey = (slug: string) =>
  ["status-counts", slug, "inbox"] as const;

async function fetchRequestInbox(slug: string): Promise<RequestInbox | null> {
  const res = await client.workspace.requestInbox.$get({ slug });
  if (!res.ok) return null;
  return safeJson<RequestInbox>(res);
}

export function useRequestInbox(slug: string) {
  return useQuery({
    queryKey: requestInboxKey(slug),
    queryFn: () => fetchRequestInbox(slug),
    enabled: Boolean(slug),
    staleTime: 30_000,
    gcTime: 300_000,
  });
}

/** What the team still has to do: replies, reviews, new requests and updates to send. */
export function needsYouCount(inbox: RequestInbox) {
  return inbox.reply.total + inbox.review.total + inbox.fresh;
}

export function inboxCount(inbox: RequestInbox) {
  return needsYouCount(inbox) + inbox.announce.total;
}
