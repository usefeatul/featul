import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { helpArticle, helpCollection, helpSearchGap } from "@featul/db";
import { extractTiptapPlainText } from "../router/widget/resolve";
import {
  findHelpPageWorkspace,
  helpArticleWords,
  helpReadMinutes,
  loadHelpTree,
  searchHelpArticles,
  type HelpPageWorkspace,
  type HelpTree,
} from "./queries";
import { helpPlainTextWithBlocks } from "./passage";
import { normalizeHelpQuery } from "./stats";
import { helpQueryTerms } from "./terms";

type Db = any;

export { helpQueryTerms };

// Stored, GIN-indexed vectors kept current by a database trigger (see the help_article schema).
const headingVector = helpArticle.headingVector;
const documentVector = helpArticle.searchVector;

export type RankedHelpArticle = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  collectionId: string | null;
  collectionName: string | null;
};

/**
 * Published articles matching any topic word, best first. Unlike the as-you-type title search,
 * this handles whole questions and feedback titles. `strict` matches whole words in the title or
 * summary only, for places where a weak suggestion is worse than none.
 */
export async function rankHelpArticles(
  db: Db,
  workspaceId: string,
  text: string,
  { limit = 5, strict = false }: { limit?: number; strict?: boolean } = {},
): Promise<RankedHelpArticle[]> {
  const terms = helpQueryTerms(text);
  if (terms.length === 0) return [];
  // Prefix matching helps recall for questions, but turns "mode" into "moderation" and
  // "change" into "changelog", so whole-word matches always rank first.
  const exact = sql`to_tsquery('english', ${terms.join(" | ")})`;
  const query = strict ? exact : sql`to_tsquery('english', ${terms.map((t) => `${t}:*`).join(" | ")})`;
  return db
    .select({
      id: helpArticle.id,
      title: helpArticle.title,
      slug: helpArticle.slug,
      summary: helpArticle.summary,
      collectionId: helpArticle.collectionId,
      collectionName: helpCollection.name,
    })
    .from(helpArticle)
    .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
    .where(
      and(
        eq(helpArticle.workspaceId, workspaceId),
        eq(helpArticle.status, "published"),
        strict ? sql`${headingVector} @@ ${query}` : sql`${documentVector} @@ ${query}`,
      ),
    )
    .orderBy(
      sql`ts_rank(${documentVector}, ${exact}) desc`,
      sql`ts_rank(${documentVector}, ${query}) desc`,
      desc(helpArticle.viewCount),
    )
    .limit(limit);
}

/** Plain text of each article, keyed by id, for building an AI prompt. */
export async function helpArticleTexts(db: Db, workspaceId: string, ids: string[]) {
  if (ids.length === 0) return new Map<string, string>();
  const rows: Array<{ id: string; content: unknown }> = await db
    .select({ id: helpArticle.id, content: helpArticle.content })
    .from(helpArticle)
    .where(
      and(
        eq(helpArticle.workspaceId, workspaceId),
        eq(helpArticle.status, "published"),
        inArray(helpArticle.id, ids),
      ),
    );
  // Block breaks kept, so the answer's passage (passage.ts) and the model both see where sentences end.
  return new Map(rows.map((row) => [row.id, helpPlainTextWithBlocks(row.content) ?? extractTiptapPlainText(row.content)]));
}

/** The published article the team pointed a search to from its search gap, if any. */
export async function pointedHelpArticle(db: Db, workspaceId: string, text: string): Promise<RankedHelpArticle | null> {
  const query = normalizeHelpQuery(text);
  if (query.length < 2) return null;
  const [row] = await db
    .select({
      id: helpArticle.id,
      title: helpArticle.title,
      slug: helpArticle.slug,
      summary: helpArticle.summary,
      collectionId: helpArticle.collectionId,
      collectionName: helpCollection.name,
    })
    .from(helpSearchGap)
    .innerJoin(helpArticle, eq(helpSearchGap.articleId, helpArticle.id))
    .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
    .where(
      and(
        eq(helpSearchGap.workspaceId, workspaceId),
        eq(helpSearchGap.query, query),
        eq(helpSearchGap.status, "answered"),
        eq(helpArticle.status, "published"),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Results with the pointed article first, when the search has one. */
export function withPointed<T extends { id: string }>(pointed: T | null, results: T[], limit: number): T[] {
  return pointed ? [pointed, ...results.filter((result) => result.id !== pointed.id)].slice(0, limit) : results;
}

/**
 * Public help search: the article the search is pointed to, then phrase matches, then topic-word matches, so "export csv" still
 * finds "Export and import data". Analytics counts results the same way visitors see them.
 */
export async function searchHelpCenter(db: Db, workspaceId: string, query: string, limit = 8) {
  const [pointed, direct] = await Promise.all([
    pointedHelpArticle(db, workspaceId, query).catch(() => null),
    searchHelpArticles(db, workspaceId, query, limit) as Promise<RankedHelpArticle[]>,
  ]);
  if (direct.length >= limit) return withPointed(pointed, direct, limit);
  const seen = new Set(direct.map((a) => a.id));
  const ranked = await rankHelpArticles(db, workspaceId, query, { limit });
  return withPointed(pointed, [...direct, ...ranked.filter((a) => !seen.has(a.id))], limit);
}

/** A match in the as-you-type list, with its collection's icon and how long it takes to read. */
export type HelpSearchResult = RankedHelpArticle & { collectionIcon: string | null; minutes: number };

export async function withSearchDetails(db: Db, articles: RankedHelpArticle[]): Promise<HelpSearchResult[]> {
  if (articles.length === 0) return [];
  const rows: Array<{ id: string; icon: string | null; words: number }> = await db
    .select({ id: helpArticle.id, icon: helpCollection.icon, words: helpArticleWords })
    .from(helpArticle)
    .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
    .where(
      inArray(
        helpArticle.id,
        articles.map((a) => a.id),
      ),
    );
  const byId = new Map(rows.map((row) => [row.id, row]));
  return articles.map((a) => {
    const row = byId.get(a.id);
    return { ...a, collectionIcon: row?.icon ?? null, minutes: helpReadMinutes(row?.words) };
  });
}

/** The help search results page: every match for the query, best first, with the sidebar's collections. */
export type HelpSearchPageData = {
  workspace: HelpPageWorkspace;
  query: string;
  articles: RankedHelpArticle[];
  tree: HelpTree;
};

/** How many matches the results page lists; the as-you-type list stops at 8. */
const SEARCH_PAGE_LIMIT = 30;

export async function getHelpSearchPageData(db: Db, slug: string, rawQuery: string): Promise<HelpSearchPageData | null> {
  const ws = await findHelpPageWorkspace(db, slug);
  if (!ws) return null;
  const query = rawQuery.trim().slice(0, 120);
  const [tree, articles] = await Promise.all([
    loadHelpTree(db, ws.id),
    query ? searchHelpCenter(db, ws.id, query, SEARCH_PAGE_LIMIT) : Promise.resolve([] as RankedHelpArticle[]),
  ]);
  return { workspace: ws, query, articles, tree };
}
