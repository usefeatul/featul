import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  helpArticle,
  helpArticleAuthor,
  helpArticleRedirect,
  helpArticleTranslation,
  helpCenter,
  helpCollection,
  user,
  workspace,
  workspaceMember,
} from "@featul/db";
import { getWorkspaceAccessPlan } from "../shared/access";
import { getPlanLimits } from "../shared/plan";
import { getHelpWritingSummary } from "./summary";
import { HELP_ORIGINAL_LOCALE, sortByLocale } from "./locales";

type Db = any;

export type HelpCollectionSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  position: number;
  articleCount: number;
};

export type HelpArticleLink = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  collectionId: string | null;
};

export type HelpArticleAuthor = {
  id: string;
  name: string | null;
  image: string | null;
  role: "admin" | "member" | "viewer" | null;
  isOwner: boolean;
  isFeatul: boolean;
};

export type PublicHelpArticle = HelpArticleLink & {
  content: Record<string, unknown>;
  updatedAt: Date;
  publishedAt: Date | null;
  authors: HelpArticleAuthor[];
  /** The language of this page, and every language it can be read in. */
  locale: string;
  locales: string[];
  /** The address words for each of those languages: a translation's own, or the original's. */
  addresses: Record<string, string>;
};

export type PublicHelpWorkspace = { id: string; name: string; slug: string };

/** Public page workspace plus the plan features the page needs to render. */
export type HelpPageWorkspace = PublicHelpWorkspace & { askAi: boolean };

/** Every public collection with its published article links, in display order. */
export type HelpTree = {
  collections: Array<HelpCollectionSummary & { articles: HelpArticleLink[] }>;
  uncategorized: HelpArticleLink[];
};

/** An article on the home's "Recently updated" list. */
export type HelpRecentArticle = HelpArticleLink & { updatedAt: Date; collectionName: string | null };

export type HelpHomeData = HelpTree & {
  workspace: HelpPageWorkspace;
  /** The newest articles by last change, and each collection's newest change (by collection id). */
  recent: HelpRecentArticle[];
  collectionUpdatedAt: Record<string, Date>;
};

/** An article in a collection's table: when it last changed and how long it takes to read. */
export type HelpCollectionArticle = HelpArticleLink & { updatedAt: Date; minutes: number };

export type HelpCollectionPageData = {
  workspace: HelpPageWorkspace;
  collection: HelpCollectionSummary;
  articles: HelpCollectionArticle[];
  /** Everyone credited on its articles, in article order; and its newest change. */
  writers: HelpArticleAuthor[];
  updatedAt: Date | null;
  tree: HelpTree;
};

export type HelpArticlePageData = {
  workspace: HelpPageWorkspace;
  article: PublicHelpArticle;
  collection: HelpCollectionSummary | null;
  siblings: HelpArticleLink[];
  tree: HelpTree;
  previous: HelpArticleLink | null;
  next: HelpArticleLink | null;
};

const published = eq(helpArticle.status, "published");

const linkColumns = {
  id: helpArticle.id,
  title: helpArticle.title,
  slug: helpArticle.slug,
  summary: helpArticle.summary,
  collectionId: helpArticle.collectionId,
};

const articleOrder = [asc(helpArticle.position), asc(helpArticle.createdAt)];

/** Explicitly hidden only; a missing settings row counts as visible. */
export async function isHelpCenterEnabled(db: Db, workspaceId: string) {
  const [row] = await db
    .select({ isVisible: helpCenter.isVisible })
    .from(helpCenter)
    .where(eq(helpCenter.workspaceId, workspaceId))
    .limit(1);
  return row ? Boolean(row.isVisible) : true;
}

export async function countPublishedHelpArticles(db: Db, workspaceId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(helpArticle)
    .where(and(eq(helpArticle.workspaceId, workspaceId), published));
  return Number(row?.count || 0);
}

export type HelpSettings = { isVisible: boolean; publishedCount: number };

export async function getHelpSettings(db: Db, workspaceId: string): Promise<HelpSettings> {
  const [isVisible, publishedCount] = await Promise.all([
    isHelpCenterEnabled(db, workspaceId),
    countPublishedHelpArticles(db, workspaceId),
  ]);
  return { isVisible, publishedCount };
}

/**
 * The portal shows the Help tab and page whenever the help center is switched on, articles or
 * not: an empty one shows its empty state rather than disappearing.
 */
export async function isHelpCenterPublic(db: Db, workspaceId: string) {
  return isHelpCenterEnabled(db, workspaceId);
}

/** Workspace behind a public help center, or null when it is hidden or empty. */
export async function findPublicHelpWorkspace(
  db: Db,
  slug: string,
): Promise<PublicHelpWorkspace | null> {
  const [ws] = await db
    .select({ id: workspace.id, name: workspace.name, slug: workspace.slug })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1);
  if (!ws) return null;
  return (await isHelpCenterPublic(db, ws.id)) ? ws : null;
}

export async function findHelpPageWorkspace(db: Db, slug: string): Promise<HelpPageWorkspace | null> {
  const ws = await findPublicHelpWorkspace(db, slug);
  if (!ws) return null;
  const { monthlyHelpAiAnswers } = getPlanLimits(await getWorkspaceAccessPlan(ws.id));
  return { ...ws, askAi: monthlyHelpAiAnswers > 0 };
}

/** Collections that have at least one published article, with that count. */
async function listPublicCollections(
  db: Db,
  workspaceId: string,
): Promise<HelpCollectionSummary[]> {
  const rows = await db
    .select({
      id: helpCollection.id,
      name: helpCollection.name,
      slug: helpCollection.slug,
      description: helpCollection.description,
      icon: helpCollection.icon,
      position: helpCollection.position,
      articleCount: sql<number>`count(${helpArticle.id})::int`,
    })
    .from(helpCollection)
    .innerJoin(
      helpArticle,
      and(eq(helpArticle.collectionId, helpCollection.id), published),
    )
    .where(eq(helpCollection.workspaceId, workspaceId))
    .groupBy(helpCollection.id)
    .orderBy(asc(helpCollection.position), asc(helpCollection.createdAt));
  return rows.map((r: HelpCollectionSummary) => ({
    ...r,
    articleCount: Number(r.articleCount || 0),
  }));
}

function toSummary({ articles: _, ...summary }: HelpTree["collections"][number]): HelpCollectionSummary {
  return summary;
}

/** Collections plus every published article link, grouped; feeds the home grid and the sidebar. */
export async function loadHelpTree(db: Db, workspaceId: string): Promise<HelpTree> {
  const [collections, articles] = await Promise.all([
    listPublicCollections(db, workspaceId),
    db
      .select(linkColumns)
      .from(helpArticle)
      .where(and(eq(helpArticle.workspaceId, workspaceId), published))
      .orderBy(...articleOrder) as Promise<HelpArticleLink[]>,
  ]);
  const byCollection = new Map<string, HelpArticleLink[]>();
  const uncategorized: HelpArticleLink[] = [];
  for (const a of articles) {
    if (!a.collectionId) {
      uncategorized.push(a);
      continue;
    }
    const list = byCollection.get(a.collectionId) ?? [];
    list.push(a);
    byCollection.set(a.collectionId, list);
  }
  return {
    collections: collections.map((c) => ({ ...c, articles: byCollection.get(c.id) ?? [] })),
    uncategorized,
  };
}

export async function getHelpHomeData(
  db: Db,
  slug: string,
): Promise<HelpHomeData | null> {
  const ws = await findHelpPageWorkspace(db, slug);
  if (!ws) return null;

  const [tree, byUpdate] = await Promise.all([
    loadHelpTree(db, ws.id),
    db
      .select({ ...linkColumns, updatedAt: helpArticle.updatedAt, collectionName: helpCollection.name })
      .from(helpArticle)
      .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
      .where(and(eq(helpArticle.workspaceId, ws.id), published))
      .orderBy(desc(helpArticle.updatedAt)) as Promise<HelpRecentArticle[]>,
  ]);

  // Newest first, so the first article seen for a collection carries its last change.
  const collectionUpdatedAt: Record<string, Date> = {};
  for (const a of byUpdate) {
    if (a.collectionId && !collectionUpdatedAt[a.collectionId]) collectionUpdatedAt[a.collectionId] = a.updatedAt;
  }

  return { workspace: ws, ...tree, recent: byUpdate.slice(0, 5), collectionUpdatedAt };
}

/** Words in an article, from its stored plain text. */
export const helpArticleWords = sql<number>`coalesce(array_length(regexp_split_to_array(nullif(trim(${helpArticle.searchText}), ''), '\\s+'), 1), 0)`;

/** Reading time at 200 words a minute, as on the article page. */
export const helpReadMinutes = (words: number | null | undefined) => Math.max(1, Math.round(Number(words ?? 0) / 200));

export async function getHelpCollectionPageData(
  db: Db,
  slug: string,
  collectionSlug: string,
): Promise<HelpCollectionPageData | null> {
  const ws = await findHelpPageWorkspace(db, slug);
  if (!ws) return null;
  const tree = await loadHelpTree(db, ws.id);
  const match = tree.collections.find((c) => c.slug === collectionSlug);
  if (!match) return null;
  const ids = match.articles.map((a) => a.id);
  if (ids.length === 0) {
    return { workspace: ws, collection: toSummary(match), articles: [], writers: [], updatedAt: null, tree };
  }

  const rows: Array<{ id: string; updatedAt: Date; authorId: string; words: number }> = await db
    .select({
      id: helpArticle.id,
      updatedAt: helpArticle.updatedAt,
      authorId: helpArticle.authorId,
      words: helpArticleWords,
    })
    .from(helpArticle)
    .where(inArray(helpArticle.id, ids));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const articles = match.articles.flatMap((a): HelpCollectionArticle[] => {
    const row = byId.get(a.id);
    if (!row) return [];
    return [{ ...a, updatedAt: row.updatedAt, minutes: helpReadMinutes(row.words) }];
  });

  // Credited writers, or whoever created an article when nobody was picked.
  const picked: { articleId: string; userId: string }[] = await db
    .select({ articleId: helpArticleAuthor.articleId, userId: helpArticleAuthor.userId })
    .from(helpArticleAuthor)
    .where(inArray(helpArticleAuthor.articleId, ids))
    .orderBy(asc(helpArticleAuthor.position));
  const writerIds = [
    ...new Set(
      articles.flatMap((a) => {
        const credited = picked.filter((p) => p.articleId === a.id).map((p) => p.userId);
        return credited.length ? credited : [byId.get(a.id)!.authorId];
      }),
    ),
  ];
  const writers = await loadPeople(db, ws.id, writerIds);
  const updatedAt = articles.reduce<Date | null>((newest, a) => (!newest || a.updatedAt > newest ? a.updatedAt : newest), null);

  return { workspace: ws, collection: toSummary(match), articles, writers, updatedAt, tree };
}

/** Who is credited, in the order picked; whoever created it when nobody was. */
async function loadAuthors(db: Db, article: { id: string; workspaceId: string; authorId: string }) {
  const picked: { userId: string }[] = await db
    .select({ userId: helpArticleAuthor.userId })
    .from(helpArticleAuthor)
    .where(eq(helpArticleAuthor.articleId, article.id))
    .orderBy(asc(helpArticleAuthor.position));
  const ids = picked.length ? picked.map((row) => row.userId) : [article.authorId];
  return loadPeople(db, article.workspaceId, ids);
}

/** These people as shown on help pages, with their role in the workspace, in the order given. */
async function loadPeople(db: Db, workspaceId: string, ids: string[]): Promise<HelpArticleAuthor[]> {
  if (ids.length === 0) return [];
  const rows: Array<{
    id: string;
    name: string | null;
    image: string | null;
    role: HelpArticleAuthor["role"];
    ownerId: string | null;
  }> = await db
    .select({
      id: user.id,
      name: user.name,
      image: user.image,
      role: workspaceMember.role,
      ownerId: workspace.ownerId,
    })
    .from(user)
    .leftJoin(workspace, eq(workspace.id, workspaceId))
    .leftJoin(workspaceMember, and(eq(workspaceMember.workspaceId, workspaceId), eq(workspaceMember.userId, user.id)))
    .where(inArray(user.id, ids));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id): HelpArticleAuthor[] => {
    const row = byId.get(id);
    if (!row) return [];
    const { ownerId, ...person } = row;
    return [{ ...person, isOwner: id === ownerId, isFeatul: id === "featul-founder" }];
  });
}

/** Null when the article, or the asked-for translation of it, isn't published. */
export async function getHelpArticlePageData(
  db: Db,
  slug: string,
  articleSlug: string,
  locale: string = HELP_ORIGINAL_LOCALE,
): Promise<HelpArticlePageData | null> {
  const ws = await findHelpPageWorkspace(db, slug);
  if (!ws) return null;

  const columns = {
    ...linkColumns,
    content: helpArticle.content,
    updatedAt: helpArticle.updatedAt,
    publishedAt: helpArticle.publishedAt,
    authorId: helpArticle.authorId,
  };
  // A translation's own address wins; otherwise translations share the original's words.
  let [row] =
    locale === HELP_ORIGINAL_LOCALE
      ? []
      : await db
          .select(columns)
          .from(helpArticleTranslation)
          .innerJoin(helpArticle, eq(helpArticleTranslation.articleId, helpArticle.id))
          .where(
            and(
              eq(helpArticle.workspaceId, ws.id),
              eq(helpArticleTranslation.locale, locale),
              eq(helpArticleTranslation.slug, articleSlug),
              published,
            ),
          )
          .limit(1);
  if (!row) {
    [row] = await db
      .select(columns)
      .from(helpArticle)
      .where(and(eq(helpArticle.workspaceId, ws.id), eq(helpArticle.slug, articleSlug), published))
      .limit(1);
  }
  if (!row) return null;

  const [authors, translations] = await Promise.all([
    loadAuthors(db, { id: row.id, workspaceId: ws.id, authorId: row.authorId }),
    db
      .select({ locale: helpArticleTranslation.locale, slug: helpArticleTranslation.slug })
      .from(helpArticleTranslation)
      .where(and(eq(helpArticleTranslation.articleId, row.id), eq(helpArticleTranslation.status, "published"))),
  ]);

  let translated: { title: string; summary: string | null; content: Record<string, unknown>; updatedAt: Date } | null =
    null;
  if (locale !== HELP_ORIGINAL_LOCALE) {
    const [found] = await db
      .select({
        title: helpArticleTranslation.title,
        summary: helpArticleTranslation.summary,
        content: helpArticleTranslation.content,
        updatedAt: helpArticleTranslation.updatedAt,
      })
      .from(helpArticleTranslation)
      .where(
        and(
          eq(helpArticleTranslation.articleId, row.id),
          eq(helpArticleTranslation.locale, locale),
          eq(helpArticleTranslation.status, "published"),
        ),
      )
      .limit(1);
    if (!found) return null;
    translated = found;
  }

  const { authorId: _, ...rest } = row;
  const article: PublicHelpArticle = {
    ...rest,
    ...translated,
    authors,
    locale,
    locales: [
      HELP_ORIGINAL_LOCALE,
      ...sortByLocale(translations as { locale: string }[]).map((t) => t.locale),
    ],
    addresses: Object.fromEntries([
      [HELP_ORIGINAL_LOCALE, row.slug],
      ...(translations as { locale: string; slug: string | null }[]).map((t) => [t.locale, t.slug ?? row.slug]),
    ]),
  };

  const tree = await loadHelpTree(db, ws.id);
  const match = tree.collections.find((c) => c.id === article.collectionId);
  const collection = match ? toSummary(match) : null;
  const siblings = match ? match.articles : tree.uncategorized;

  const index = siblings.findIndex((s) => s.id === article.id);
  return {
    workspace: ws,
    article,
    collection,
    siblings,
    tree,
    previous: index > 0 ? (siblings[index - 1] ?? null) : null,
    next: index >= 0 ? (siblings[index + 1] ?? null) : null,
  };
}

/**
 * Where an address an article was published at before now lives, as the words for that
 * language's address. A translation also follows a change to the original's words.
 */
export async function findHelpArticleRedirect(
  db: Db,
  slug: string,
  articleSlug: string,
  locale: string = HELP_ORIGINAL_LOCALE,
): Promise<string | null> {
  const ws = await findHelpPageWorkspace(db, slug);
  if (!ws) return null;
  const locales = locale === HELP_ORIGINAL_LOCALE ? [locale] : [locale, HELP_ORIGINAL_LOCALE];
  const rows = await db
    .select({ locale: helpArticleRedirect.locale, articleId: helpArticleRedirect.articleId, slug: helpArticle.slug })
    .from(helpArticleRedirect)
    .innerJoin(helpArticle, eq(helpArticleRedirect.articleId, helpArticle.id))
    .where(
      and(
        eq(helpArticleRedirect.workspaceId, ws.id),
        eq(helpArticleRedirect.slug, articleSlug),
        inArray(helpArticleRedirect.locale, locales),
        published,
      ),
    );
  const found = (rows as { locale: string; articleId: string; slug: string }[]).sort(
    (a, b) => locales.indexOf(a.locale) - locales.indexOf(b.locale),
  )[0];
  if (!found) return null;
  if (locale === HELP_ORIGINAL_LOCALE) return found.slug;
  const [translation] = await db
    .select({ slug: helpArticleTranslation.slug })
    .from(helpArticleTranslation)
    .where(
      and(
        eq(helpArticleTranslation.articleId, found.articleId),
        eq(helpArticleTranslation.locale, locale),
        eq(helpArticleTranslation.status, "published"),
      ),
    )
    .limit(1);
  if (!translation) return null;
  return translation.slug ?? found.slug;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** Published articles whose title, summary or body mention the query; title hits rank first. */
export async function searchHelpArticles(
  db: Db,
  workspaceId: string,
  query: string,
  limit = 8,
) {
  const q = query.trim();
  if (!q) return [];
  const pattern = `%${escapeLike(q)}%`;
  return db
    .select({ ...linkColumns, collectionName: helpCollection.name })
    .from(helpArticle)
    .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
    .where(
      and(
        eq(helpArticle.workspaceId, workspaceId),
        published,
        or(
          ilike(helpArticle.title, pattern),
          ilike(helpArticle.summary, pattern),
          // Plain text, so JSON keys like "paragraph" or "type" don't match every article.
          ilike(helpArticle.searchText, pattern),
        ),
      ),
    )
    .orderBy(
      sql`case when ${helpArticle.title} ilike ${pattern} then 0 else 1 end`,
      desc(helpArticle.viewCount),
    )
    .limit(limit);
}

/** Slug unique within the workspace, suffixed -2, -3... on collision. */
export async function uniqueHelpSlug(
  db: Db,
  table: typeof helpArticle | typeof helpCollection,
  workspaceId: string,
  base: string,
  excludeId?: string,
) {
  const root = base || "untitled";
  const rows: Array<{ id: string; slug: string }> = await db
    .select({ id: table.id, slug: table.slug })
    .from(table)
    .where(
      and(
        eq(table.workspaceId, workspaceId),
        or(eq(table.slug, root), ilike(table.slug, `${escapeLike(root)}-%`)),
      ),
    );
  const taken = new Set(
    rows.filter((r) => r.id !== excludeId).map((r) => r.slug),
  );
  if (!taken.has(root)) return root;
  for (let n = 2; ; n++) {
    const candidate = `${root}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Every collection and article for the dashboard, drafts included. */
export async function getHelpAdminTree(db: Db, workspaceId: string) {
  const [collections, articles, writing] = await Promise.all([
    db
      .select({
        id: helpCollection.id,
        name: helpCollection.name,
        slug: helpCollection.slug,
        description: helpCollection.description,
        icon: helpCollection.icon,
        position: helpCollection.position,
      })
      .from(helpCollection)
      .where(eq(helpCollection.workspaceId, workspaceId))
      .orderBy(asc(helpCollection.position), asc(helpCollection.createdAt)),
    db
      .select({
        ...linkColumns,
        status: helpArticle.status,
        position: helpArticle.position,
        viewCount: helpArticle.viewCount,
        helpfulCount: helpArticle.helpfulCount,
        notHelpfulCount: helpArticle.notHelpfulCount,
        updatedAt: helpArticle.updatedAt,
        authorId: helpArticle.authorId,
        authorName: user.name,
        authorImage: user.image,
      })
      .from(helpArticle)
      .leftJoin(user, eq(helpArticle.authorId, user.id))
      .where(eq(helpArticle.workspaceId, workspaceId))
      .orderBy(...articleOrder),
    getHelpWritingSummary(db, workspaceId),
  ]);

  const authorsOf = new Map<string, HelpAdminPerson[]>();
  for (const { articleId, ...person } of writing.authors) {
    authorsOf.set(articleId, [...(authorsOf.get(articleId) ?? []), person]);
  }
  const languagesOf = new Map<string, HelpAdminLanguage[]>();
  for (const { articleId, ...language } of writing.languages) {
    languagesOf.set(articleId, [...(languagesOf.get(articleId) ?? []), language]);
  }

  return {
    collections,
    articles: articles.map((article: { id: string; authorId: string; authorName: string | null; authorImage: string | null }) => ({
      ...article,
      // Until someone picks authors, it is whoever created it.
      authors: authorsOf.get(article.id) ?? [
        { id: article.authorId, name: article.authorName, image: article.authorImage },
      ],
      languages: sortByLocale(languagesOf.get(article.id) ?? []),
    })),
  };
}

export type HelpAdminPerson = { id: string; name: string | null; image: string | null };
export type HelpAdminLanguage = {
  locale: string;
  status: "draft" | "published";
  outdated: boolean;
  /** Its own address words, or null for the original's. */
  slug: string | null;
};

export async function nextHelpPosition(
  db: Db,
  table: typeof helpArticle | typeof helpCollection,
  where: ReturnType<typeof and> | ReturnType<typeof eq>,
) {
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${table.position}), -1)::int` })
    .from(table)
    .where(where);
  return Number(row?.max ?? -1) + 1;
}

