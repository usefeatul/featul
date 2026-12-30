import { ACTIVITY_ACTIONS } from "@featul/api/activity/actions";
import { previewText } from "@/lib/post/plain";
import { normalizeRoadmapStatus, statusLabel } from "@/lib/roadmap";
import type { ActivityItem } from "@/types/activity";

export type FeedTone = "blue" | "purple" | "orange" | "green" | "yellow" | "pink" | "red" | "gray";

export type FeedIcon = "comment" | "status" | "upvote" | "plus" | "tag" | "changelog" | "trash" | "edit";

/** One line of a member's log, read as verb, subject, then the rest. */
export type FeedEntry = {
  tone: FeedTone;
  icon: FeedIcon;
  /** "commented on" */
  verb: string;
  /** What it was done to. */
  subject?: string;
  /** Closes the line: "to In progress". */
  after?: string;
  quote?: string;
};

type Style = Pick<FeedEntry, "tone" | "icon" | "verb">;

const style = (tone: FeedTone, icon: FeedIcon, verb: string): Style => ({ tone, icon, verb });

const A = ACTIVITY_ACTIONS;

const STYLES: Record<string, Style> = {
  [A.POST_CREATED]: style("green", "plus", "posted"),
  [A.POST_DELETED]: style("red", "trash", "deleted the request"),
  [A.POST_REPORTED]: style("red", "edit", "reported"),
  [A.POST_MERGED]: style("purple", "status", "merged a request into"),
  [A.POST_BOARD_UPDATED]: style("purple", "status", "moved"),
  [A.POST_VOTED]: style("orange", "upvote", "upvoted"),
  [A.POST_VOTE_REMOVED]: style("gray", "upvote", "removed their upvote from"),
  [A.POST_VOTER_ADDED]: style("orange", "upvote", "added a voter to"),
  [A.POST_VOTER_REMOVED]: style("gray", "upvote", "removed a voter from"),
  [A.COMMENT_CREATED]: style("blue", "comment", "commented on"),
  [A.COMMENT_UPDATED]: style("blue", "comment", "edited a comment on"),
  [A.COMMENT_DELETED]: style("gray", "trash", "deleted a comment on"),
  [A.COMMENT_VOTED]: style("orange", "upvote", "voted on a comment on"),
  [A.COMMENT_VOTE_CHANGED]: style("orange", "upvote", "changed a vote on a comment on"),
  [A.COMMENT_VOTE_REMOVED]: style("gray", "upvote", "removed a vote from a comment on"),
  [A.COMMENT_MARKED_INTERNAL]: style("gray", "comment", "made a comment internal on"),
  [A.COMMENT_MARKED_EXTERNAL]: style("gray", "comment", "made a comment public on"),
  [A.COMMENT_REPORTED]: style("red", "comment", "reported a comment on"),
  [A.COMMENT_PINNED]: style("blue", "comment", "pinned a comment on"),
  [A.COMMENT_UNPINNED]: style("gray", "comment", "unpinned a comment on"),
  [A.CHANGELOG_ENTRY_PUBLISHED]: style("pink", "changelog", "published"),
  [A.CHANGELOG_ENTRY_CREATED]: style("pink", "changelog", "started the changelog entry"),
  [A.CHANGELOG_ENTRY_UPDATED]: style("pink", "changelog", "updated the changelog entry"),
  [A.CHANGELOG_ENTRY_DELETED]: style("gray", "trash", "deleted the changelog entry"),
  [A.CHANGELOG_NOTRA_IMPORTED]: style("pink", "changelog", "imported an entry from Notra"),
  [A.CHANGELOG_NOTRA_IMPORT_FAILED]: style("red", "changelog", "had a Notra import fail"),
  [A.CHANGELOG_NOTRA_CONNECTION_SAVED]: style("gray", "changelog", "connected Notra"),
  [A.CHANGELOG_NOTRA_CONNECTION_DELETED]: style("gray", "changelog", "disconnected Notra"),
  [A.TAG_CREATED]: style("yellow", "tag", "created the tag"),
  [A.TAG_DELETED]: style("gray", "tag", "deleted the tag"),
  [A.CHANGELOG_TAG_CREATED]: style("yellow", "tag", "created the changelog tag"),
  [A.CHANGELOG_TAG_DELETED]: style("gray", "tag", "deleted the changelog tag"),
  [A.API_KEY_CREATED]: style("gray", "edit", "created an API key"),
  [A.API_KEY_REVOKED]: style("gray", "edit", "revoked an API key"),
};

function tagNames(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .flatMap((tag) => {
      const name = (tag as { name?: unknown })?.name;
      return typeof name === "string" && name ? [name] : [];
    })
    .join(", ");
}

/** What changed when a request was edited. */
function describeEdit(item: ActivityItem): Style & Pick<FeedEntry, "after"> {
  const meta = item.metadata ?? {};
  const from = typeof meta.fromStatus === "string" ? meta.fromStatus : "";
  const to = typeof meta.toStatus === "string" ? meta.toStatus : "";
  if (from && to && from !== to) {
    return { ...style("purple", "status", "moved"), after: `to ${statusLabel(normalizeRoadmapStatus(to))}` };
  }
  if (meta.hasTagsChange) {
    const added = tagNames(meta.addedTags);
    const removed = tagNames(meta.removedTags);
    if (added && !removed) return { ...style("yellow", "tag", "tagged"), after: `as ${added}` };
    if (removed && !added) return style("gray", "tag", `removed ${removed} from`);
    return style("yellow", "tag", "changed the tags of");
  }
  if (typeof meta.toBoardName === "string") {
    return { ...style("purple", "status", "moved"), after: `to ${meta.toBoardName}` };
  }
  return style("gray", "edit", item.type === A.POST_UPDATED ? "edited" : "updated");
}

export function describeActivity(item: ActivityItem): FeedEntry {
  const subject = item.post?.title || item.title || undefined;

  if (item.type === A.POST_UPDATED || item.type === A.POST_META_UPDATED) {
    return { ...describeEdit(item), subject };
  }

  const known = STYLES[item.type] ?? style("gray", "edit", item.type.replace(/_/g, " "));
  const entry: FeedEntry = { ...known };

  if (item.entity === "tag" || item.entity === "changelog_tag") {
    const name = item.title || (typeof item.metadata?.slug === "string" ? item.metadata.slug : "");
    return { ...entry, subject: name || undefined };
  }
  // The Notra and API key rows carry no title worth repeating.
  if (item.type.startsWith("changelog_notra") || item.type.startsWith("api_key")) return entry;

  if (item.type === A.COMMENT_CREATED && item.metadata?.isInternal) entry.verb = "added an internal note on";
  if (item.excerpt) entry.quote = previewText(item.excerpt) || undefined;
  if (item.type === A.POST_CREATED) {
    if (!subject) return { ...entry, verb: "posted a new request" };
    return { ...entry, subject, after: item.post ? `in ${item.post.boardName}` : undefined };
  }
  if (item.type === A.CHANGELOG_ENTRY_PUBLISHED && !subject) return { ...entry, verb: "published a changelog entry" };
  if (item.type === A.POST_BOARD_UPDATED && typeof item.metadata?.toBoardName === "string") {
    return { ...entry, subject, after: `to ${item.metadata.toBoardName}` };
  }
  return { ...entry, subject };
}

/** Where a line leads; nothing when what it was about is gone. */
export function activityHref(item: ActivityItem, workspaceSlug: string): string | undefined {
  const base = `/workspaces/${workspaceSlug}`;
  if (item.post) return `${base}/requests/${item.post.slug}`;
  if (item.entity === "changelog_entry" && item.entityId && item.type !== A.CHANGELOG_ENTRY_DELETED) {
    return `${base}/changelog/${item.entityId}/edit`;
  }
  return undefined;
}
