import type { ActivityChange } from "@featul/api/activity/details";
import type { PostActivityItem } from "@featul/api/activity/post";
import type { CommentData } from "../../types/comment";

export type TimelineFilter = "all" | "comments" | "internal" | "changes";

export type TimelineEntry =
  | { type: "comment"; id: string; comment: CommentData }
  /** One change of an event. Events without detail have no `change`. */
  | { type: "event"; id: string; item: PostActivityItem; change?: ActivityChange }
  /** Stands in for older comments that are folded away. */
  | { type: "earlier"; id: "earlier"; count: number };

/** How many threads stay open before the older ones fold into one row. */
const VISIBLE_THREADS = 6;
const KEPT_THREADS = 5;

const time = (value: string) => new Date(value).getTime();

/** Every reply under a comment, however deep. */
export function threadReplies(comments: CommentData[], rootId: string) {
  const replies: CommentData[] = [];
  const parents = [rootId];
  for (let i = 0; i < parents.length; i++) {
    for (const comment of comments) {
      if (comment.parentId !== parents[i]) continue;
      replies.push(comment);
      parents.push(comment.id);
    }
  }
  return replies.sort((a, b) => time(a.createdAt) - time(b.createdAt));
}

/** Status changes, merges and the creation stay when minor edits are hidden. */
function isMajor(entry: Extract<TimelineEntry, { type: "event" }>) {
  const kind = entry.change?.kind ?? entry.item.kind;
  return kind === "status" || kind === "merge" || kind === "unmerge" || kind === "created";
}

function toEntries(item: PostActivityItem) {
  const changes = item.changes.length ? item.changes : [undefined];
  return changes.map((change, index) => ({
    type: "event" as const,
    id: `${item.id}-${index}`,
    item,
    change,
  }));
}

/**
 * Comments and activity as one list, newest first, with pinned comments on top.
 * While older activity is still unloaded, comments older than what is loaded are
 * held back so later pages never slot in above something already on screen.
 */
export function buildTimeline({
  comments,
  items,
  hasMoreItems,
  filter,
  showAll,
  showEarlier,
}: {
  comments: CommentData[];
  items: PostActivityItem[];
  hasMoreItems: boolean;
  filter: TimelineFilter;
  showAll: boolean;
  showEarlier: boolean;
}): TimelineEntry[] {
  const withEvents = filter === "all" || filter === "changes";
  const events = withEvents
    ? items.flatMap(toEntries).filter((entry) => showAll || isMajor(entry))
    : [];

  let threads =
    filter === "changes" ? [] : comments.filter((comment) => !comment.parentId);
  if (filter === "internal")
    threads = threads.filter(
      (thread) =>
        thread.isInternal ||
        threadReplies(comments, thread.id).some((reply) => reply.isInternal),
    );
  threads.sort((a, b) => time(b.createdAt) - time(a.createdAt));

  const pinned = threads.filter((thread) => thread.isPinned);
  let others = threads.filter((thread) => !thread.isPinned);
  const oldestLoaded = items.at(-1);
  if (withEvents && hasMoreItems && oldestLoaded)
    others = others.filter(
      (thread) => time(thread.createdAt) >= time(oldestLoaded.createdAt),
    );

  const hidden =
    !showEarlier && others.length > VISIBLE_THREADS
      ? others.slice(KEPT_THREADS)
      : [];
  const hiddenIds = new Set(hidden.map((thread) => thread.id));

  const entries: TimelineEntry[] = pinned.map((comment) => ({
    type: "comment",
    id: comment.id,
    comment,
  }));
  let next = 0;
  const takeThreads = (since: number) => {
    let thread = others[next];
    while (thread && time(thread.createdAt) >= since) {
      if (!hiddenIds.has(thread.id))
        entries.push({ type: "comment", id: thread.id, comment: thread });
      else if (thread.id === hidden[0]?.id)
        entries.push({
          type: "earlier",
          id: "earlier",
          count: hidden.reduce(
            (total, item) =>
              total + 1 + threadReplies(comments, item.id).length,
            0,
          ),
        });
      thread = others[++next];
    }
  };
  for (const event of events) {
    takeThreads(time(event.item.createdAt));
    entries.push(event);
  }
  takeThreads(Number.NEGATIVE_INFINITY);
  return entries;
}
