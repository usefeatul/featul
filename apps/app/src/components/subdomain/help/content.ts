import type { JSONContent } from "@tiptap/core";
import type { NotionColor } from "@/components/requests/page/notion";

export type HelpHeading = { id: string; text: string; level: number };

function textOf(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(textOf).join("");
}

function anchor(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

/** Headings in document order with stable, de-duplicated anchor ids. */
export function extractHeadings(doc: JSONContent | null | undefined): HelpHeading[] {
  const out: HelpHeading[] = [];
  const seen = new Map<string, number>();
  const visit = (node: JSONContent) => {
    if (node.type === "heading") {
      const text = textOf(node).trim();
      if (text) {
        const base = anchor(text);
        const n = seen.get(base) ?? 0;
        seen.set(base, n + 1);
        out.push({
          id: n ? `${base}-${n + 1}` : base,
          text,
          level: Number(node.attrs?.level ?? 2),
        });
      }
      return;
    }
    node.content?.forEach(visit);
  };
  if (doc) visit(doc);
  return out;
}

/** Reading time at ~200 words a minute, never under one minute. */
export function readingMinutes(doc: JSONContent | null | undefined) {
  let words = 0;
  const visit = (node: JSONContent) => {
    if (node.type === "text") words += (node.text ?? "").split(/\s+/).filter(Boolean).length;
    node.content?.forEach(visit);
  };
  if (doc) visit(doc);
  return Math.max(1, Math.round(words / 200));
}

/** English is the article's own address; each translation sits under it. */
export const helpArticleHref = (slug: string, locale = "en") =>
  `/help/articles/${encodeURIComponent(slug)}${locale === "en" ? "" : `/${locale}`}`;
/** The same article as plain Markdown, served by help/articles/[article]/md. */
export const helpArticleMarkdownHref = (slug: string, locale = "en") => `${helpArticleHref(slug, locale)}.md`;
export const helpCollectionHref = (slug: string) => `/help/collections/${encodeURIComponent(slug)}`;

/** The search results page for a query. */
export const helpSearchHref = (query: string) => `/help/search?q=${encodeURIComponent(query.trim())}`;

/** Each collection icon keeps one Notion colour: the icon in that hue, its cover in that tint. */
const ICON_COLOR = {
  sparkles: "orange",
  chat: "blue",
  bulb: "purple",
  book: "green",
  bolt: "yellow",
  settings: "gray",
  puzzle: "pink",
  user: "brown",
  card: "blue",
  shield: "red",
} as const satisfies Record<string, NotionColor>;

export function helpIconColor(icon: string | null | undefined): NotionColor {
  return ICON_COLOR[(icon ?? "book") as keyof typeof ICON_COLOR] ?? "gray";
}

/** Notion's background tints, for a collection's cover. */
export const helpCoverTint: Record<NotionColor, string> = {
  gray: "bg-[#F1F1EF] dark:bg-[#2F2F2F]",
  brown: "bg-[#F4EEEE] dark:bg-[#2F2723]",
  orange: "bg-[#FBECDD] dark:bg-[#38281E]",
  yellow: "bg-[#FBF3DB] dark:bg-[#392E1E]",
  green: "bg-[#EDF3EC] dark:bg-[#222B26]",
  blue: "bg-[#E7F3F8] dark:bg-[#1D282E]",
  purple: "bg-[#F6F3F9] dark:bg-[#2B2431]",
  pink: "bg-[#FAF1F5] dark:bg-[#302228]",
  red: "bg-[#FDEBEC] dark:bg-[#362422]",
};
