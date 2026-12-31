"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { HelpArticleTrend } from "@featul/api/help/analytics";
import { getSlugFromPath } from "@/config/nav";
import { useFilterPopover } from "@/lib/filter/store";
import { helpfulRatio, type HelpAdminArticle, type HelpAdminCollection, type HelpAdminTree } from "../types";

export type ArticleStatus = HelpAdminArticle["status"];

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = { published: "Published", draft: "Draft" };

export type ArticleSort = "order" | "views" | "helpful" | "updated";

/** `order` is the order readers see, and the only one rows can be dragged in. */
export const ARTICLE_SORT_LABELS: Record<ArticleSort, string> = {
  order: "Help center order",
  views: "Most viewed",
  helpful: "Least helpful",
  updated: "Recently updated",
};

export type ArticleView = { status?: ArticleStatus; author?: string; sort: ArticleSort; search: string };

export type ArticleGroup = {
  /** The collection's id, or `none`. */
  key: string;
  collection: HelpAdminCollection | null;
  /** Every article in the collection, in help center order. */
  all: HelpAdminArticle[];
  /** The ones the current filters leave, in the chosen order. */
  shown: HelpAdminArticle[];
};

export const NO_COLLECTION = "none";

export function groupKeyOf(article: Pick<HelpAdminArticle, "collectionId">) {
  return article.collectionId ?? NO_COLLECTION;
}

function matches(article: HelpAdminArticle, view: ArticleView) {
  if (view.status && article.status !== view.status) return false;
  if (view.author && !article.authors.some((person) => person.id === view.author)) return false;
  const search = view.search.trim().toLowerCase();
  if (search && !`${article.title}\n${article.summary ?? ""}`.toLowerCase().includes(search)) return false;
  return true;
}

const time = (value: string | Date) => new Date(value).getTime();

type Compare = (a: HelpAdminArticle, b: HelpAdminArticle) => number;

const SORTS: Record<Exclude<ArticleSort, "order">, Compare> = {
  views: (a, b) => b.viewCount - a.viewCount,
  // Articles nobody has voted on say nothing yet, so they go last.
  helpful: (a, b) => (helpfulRatio(a) ?? 101) - (helpfulRatio(b) ?? 101),
  updated: (a, b) => time(b.updatedAt) - time(a.updatedAt),
};

/** Most viewed lately, as the Views column shows; all-time views settle ties. */
function byRecentViews(trends: Record<string, HelpArticleTrend>): Compare {
  const recent = (article: HelpAdminArticle) => trends[article.id]?.views ?? 0;
  return (a, b) => recent(b) - recent(a) || SORTS.views(a, b);
}

/**
 * Collections in order, then the articles without one. With `trends` (recent views by article),
 * Most viewed goes by those, as the Views column does.
 */
export function groupArticles(
  tree: HelpAdminTree,
  view: ArticleView,
  trends?: Record<string, HelpArticleTrend>,
): ArticleGroup[] {
  const compare = view.sort === "views" && trends ? byRecentViews(trends) : view.sort === "order" ? undefined : SORTS[view.sort];
  const byCollection = new Map<string, HelpAdminArticle[]>();
  for (const article of tree.articles) {
    const key = groupKeyOf(article);
    const list = byCollection.get(key);
    if (list) list.push(article);
    else byCollection.set(key, [article]);
  }
  const group = (collection: HelpAdminCollection | null): ArticleGroup => {
    const all = byCollection.get(collection?.id ?? NO_COLLECTION) ?? [];
    const shown = all.filter((article) => matches(article, view));
    // Sorting is stable, so ties keep the help center's order.
    if (compare) shown.sort(compare);
    return { key: collection?.id ?? NO_COLLECTION, collection, all, shown };
  };
  return [...tree.collections.map(group), group(null)];
}

type ViewKey = "status" | "author" | "sort" | "q";

/** The table's filters and sort, kept in the URL, and whether the column names show their menus. */
export function useArticleViewState() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const [mode, setMode] = useFilterPopover("help-column-filters");

  const status = searchParams.get("status");
  const sort = searchParams.get("sort");
  const author = searchParams.get("author");
  const search = searchParams.get("q") ?? "";
  const view = useMemo<ArticleView>(
    () => ({
      status: status === "draft" || status === "published" ? status : undefined,
      author: author || undefined,
      sort: sort === "views" || sort === "helpful" || sort === "updated" ? sort : "order",
      search,
    }),
    [status, author, sort, search],
  );

  // Everything is already loaded, so the URL changes without asking the server for anything.
  const setView = useCallback((changes: Partial<Record<ViewKey, string | undefined>>) => {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
  }, []);

  return {
    slug,
    view,
    mode,
    toggleMode: () => setMode(!mode),
    isFiltering: Boolean(view.status || view.author || view.search.trim()),
    setView,
    clearAll: () => setView({ status: undefined, author: undefined, q: undefined }),
  };
}
