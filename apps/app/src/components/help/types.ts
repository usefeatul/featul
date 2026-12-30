import type { JSONContent } from "@featul/editor";

export type HelpAdminCollection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  position: number;
};

export type HelpPerson = { id: string; name: string | null; image: string | null };

/** A translation of an article, as the table and the editor list it. */
export type HelpArticleLanguage = {
  locale: string;
  status: "draft" | "published";
  /** The English text changed after this was last checked. */
  outdated: boolean;
  /** Its own address words, or null to use the English article's. */
  slug: string | null;
};

export type HelpAdminArticle = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  collectionId: string | null;
  status: "draft" | "published";
  position: number;
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  updatedAt: string | Date;
  authorId: string;
  authorName: string | null;
  authorImage: string | null;
  /** Everyone credited, the creator when nobody was picked. */
  authors: HelpPerson[];
  languages: HelpArticleLanguage[];
};

export type HelpAdminTree = {
  collections: HelpAdminCollection[];
  articles: HelpAdminArticle[];
};

/** One article in full, as the editor needs it. */
export type HelpArticleRecord = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: JSONContent;
  collectionId: string | null;
  status: "draft" | "published";
  authorId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

/** Helpful share of all votes, or null before anyone has voted. */
export function helpfulRatio(a: Pick<HelpAdminArticle, "helpfulCount" | "notHelpfulCount">) {
  const total = a.helpfulCount + a.notHelpfulCount;
  return total > 0 ? Math.round((a.helpfulCount / total) * 100) : null;
}
