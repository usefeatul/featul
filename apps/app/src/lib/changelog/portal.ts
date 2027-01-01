import type { JSONContent } from "@tiptap/core";
import type { RelatedPost } from "@featul/api/changelog/related";
import type { Role } from "@/types/team";

export type PortalChangelogAuthor = {
  name?: string | null;
  image?: string | null;
  role?: Role | null;
  isOwner?: boolean;
};

/** A published changelog entry as the public portal shows it, in the list, the side peek and its page. */
export type PortalChangelogEntry = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: JSONContent | null;
  coverImage: string | null;
  /** ISO time, so the server and the browser hand over the same thing. */
  publishedAt: string | null;
  author?: PortalChangelogAuthor;
  /** Every credited author in order; `author` is the first. */
  authors: PortalChangelogAuthor[];
  tags: Array<{ id: string; name: string; slug?: string }>;
  /** The ideas this update shipped, with their votes. */
  relatedPosts: RelatedPost[];
  /** Kept above newer entries by the team. */
  isPinned: boolean;
  /** Highlighted by the team. */
  isFeatured: boolean;
};

function toAuthor(value: unknown): PortalChangelogAuthor | undefined {
  if (!value || typeof value !== "object") return undefined;
  const author = value as Record<string, unknown>;
  return {
    name: typeof author.name === "string" ? author.name : null,
    image: typeof author.image === "string" ? author.image : null,
    role: typeof author.role === "string" ? (author.role as Role) : null,
    isOwner: Boolean(author.isOwner),
  };
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  const date = new Date(value as string | Date);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Reads an entry from `changelog.entriesList` or `changelog.entriesGet`. */
export function toPortalEntry(raw: Record<string, unknown>): PortalChangelogEntry {
  const author = toAuthor(raw.author);
  const authors = Array.isArray(raw.authors)
    ? raw.authors.map(toAuthor).filter((item): item is PortalChangelogAuthor => Boolean(item))
    : [];
  return {
    id: String(raw.id),
    title: String(raw.title ?? ""),
    slug: String(raw.slug ?? ""),
    summary: typeof raw.summary === "string" && raw.summary.trim() ? raw.summary.trim() : null,
    content: raw.content && typeof raw.content === "object" ? (raw.content as JSONContent) : null,
    coverImage: typeof raw.coverImage === "string" && raw.coverImage ? raw.coverImage : null,
    publishedAt: toIso(raw.publishedAt),
    author,
    authors: authors.length > 0 ? authors : author ? [author] : [],
    tags: Array.isArray(raw.tags)
      ? (raw.tags as Array<{ id: string; name: string; slug?: string }>).filter((tag) => tag && tag.id && tag.name)
      : [],
    relatedPosts: Array.isArray(raw.relatedPosts) ? (raw.relatedPosts as RelatedPost[]) : [],
    isPinned: raw.isPinned === true,
    isFeatured: raw.isFeatured === true,
  };
}

/** "Ships 3 ideas · 214 votes", or nothing when the entry shipped none. */
export function shippedSummary(posts: RelatedPost[]): { ideas: string; votes: string | null } | null {
  if (posts.length === 0) return null;
  const votes = posts.reduce((sum, post) => sum + (post.upvotes ?? 0), 0);
  return {
    ideas: `${posts.length} ${posts.length === 1 ? "idea" : "ideas"}`,
    votes: votes > 0 ? `${votes.toLocaleString("en-US")} ${votes === 1 ? "vote" : "votes"}` : null,
  };
}

export const changelogEntryHref = (slug: string) => `/changelog/p/${encodeURIComponent(slug)}`;
