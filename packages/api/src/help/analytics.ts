import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import {
  board,
  changelogEntry,
  helpArticle,
  helpArticleDaily,
  helpArticleTranslation,
  helpArticleVersion,
  helpSearchDaily,
  user,
} from "@featul/db";
import { extractLinks } from "./links";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "./locales";
import { helpQueryTerms } from "./rank";
import { getPlanLimits } from "../shared/plan";
import { utcDay } from "./stats";

type Db = any;

/** Which analytics a plan includes. */
export type HelpAnalyticsAccess = { trends: boolean; searches: boolean; askAi: boolean };

export function helpAnalyticsAccess(plan: string): HelpAnalyticsAccess {
  const limits = getPlanLimits(plan);
  return {
    trends: limits.allowHelpAnalytics,
    searches: limits.allowHelpSearchInsights,
    askAi: limits.monthlyHelpAiAnswers > 0,
  };
}

/** The period the articles table and the Views property look back over. */
export const HELP_TREND_DAYS = 30;
export const HELP_SERIES_DAYS = [7, 30, 90] as const;
export type HelpSeriesDays = (typeof HELP_SERIES_DAYS)[number];

/** One article over the last {@link HELP_TREND_DAYS} days. */
export type HelpArticleTrend = {
  /** Views per day, oldest first, one entry for each day of the period. */
  daily: number[];
  views: number;
  /** Views in the same number of days just before. */
  previous: number;
  /** Votes cast in the period. */
  helpful: number;
  notHelpful: number;
};

export type HelpArticleTrends = {
  /** False on plans without help center analytics: only all-time counts are shown. */
  allowed: boolean;
  days: number;
  /** By article id. Articles nobody has read in either period are left out. */
  articles: Record<string, HelpArticleTrend>;
};

/** The last `count` UTC days, oldest first. */
function lastDays(count: number) {
  const out: string[] = [];
  const now = Date.now();
  for (let i = count - 1; i >= 0; i--) out.push(utcDay(new Date(now - i * 86_400_000)));
  return out;
}

const n = (value: unknown) => Number(value ?? 0);
const dayOf = (value: unknown) => String(value).slice(0, 10);

type DailyRow = { articleId: string; day: string; views: number; helpful: number; notHelpful: number };

/** Every article's views per day and recent votes, for the table and the Views property. */
export async function getHelpArticleTrends(db: Db, workspaceId: string, allowed: boolean): Promise<HelpArticleTrends> {
  const days = HELP_TREND_DAYS;
  if (!allowed) return { allowed, days, articles: {} };

  // This period and the one before it, so each article can show its change.
  const window = lastDays(days * 2);
  const period = window.slice(days);
  const position = new Map(period.map((day, index) => [day, index]));
  const rows: DailyRow[] = await db
    .select({
      articleId: helpArticleDaily.articleId,
      day: helpArticleDaily.day,
      views: helpArticleDaily.views,
      helpful: helpArticleDaily.helpful,
      notHelpful: helpArticleDaily.notHelpful,
    })
    .from(helpArticleDaily)
    .where(and(eq(helpArticleDaily.workspaceId, workspaceId), gte(helpArticleDaily.day, window[0]!)));

  const articles: Record<string, HelpArticleTrend> = {};
  for (const row of rows) {
    const trend = (articles[row.articleId] ??= {
      daily: Array.from({ length: days }, () => 0),
      views: 0,
      previous: 0,
      helpful: 0,
      notHelpful: 0,
    });
    const index = position.get(dayOf(row.day));
    if (index === undefined) {
      trend.previous += n(row.views);
      continue;
    }
    trend.daily[index]! += n(row.views);
    trend.views += n(row.views);
    trend.helpful += n(row.helpful);
    trend.notHelpful += n(row.notHelpful);
  }
  return { allowed, days, articles };
}

/** What changed about an article: kept to the kinds a reader's numbers can answer to. */
export type HelpArticleEventKind = "edit" | "translation" | "changelog";

/**
 * What the numbers did around an event. Views are per day: the week before against the week
 * after, or against the day itself for a changelog link, which brings readers all at once.
 */
export type HelpArticleEventEffect =
  | { kind: "views"; before: number; after: number; sameDay: boolean }
  | { kind: "helpful"; before: number; after: number }
  /** Too little time has passed since to tell. */
  | { kind: "soon" }
  | { kind: "none" };

export type HelpArticleEvent = {
  id: string;
  kind: HelpArticleEventKind;
  day: string;
  title: string;
  detail: string | null;
  /** The last version saved that day, for an edit. */
  versionId?: string;
  /** For a translation. */
  locale?: string;
  /** For a changelog link. */
  entryId?: string;
  effect: HelpArticleEventEffect;
};

export type HelpArticleDay = { day: string; views: number; helpful: number; notHelpful: number };

export type HelpArticleAnalytics = {
  allowed: boolean;
  days: number;
  /** One entry for each day of the period, oldest first. */
  series: HelpArticleDay[];
  views: number;
  /** Views in the same number of days just before. */
  previous: number;
  helpful: number;
  notHelpful: number;
  /** Newest first. */
  events: HelpArticleEvent[];
  /** Searches whose words are all in the article, most searched first. */
  searches: { allowed: boolean; items: { query: string; count: number }[] };
  /** Its place among the workspace's articles by views in the period; unset when nobody read it. */
  rank: { position: number; total: number } | null;
  /** Languages the workspace's other articles are in and this one isn't, most used first. */
  missingLocales: string[];
};

/** How far either side of an event its effect is measured. */
const EFFECT_DAYS = 7;
/** Votes needed on both sides before a change in helpful is worth showing. */
const MIN_VOTES = 5;
const SEARCH_LIMIT = 8;

const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const ratio = (yes: number, no: number) => Math.round((yes / (yes + no)) * 100);

function effectOf(
  kind: HelpArticleEventKind,
  day: string,
  byDay: Map<string, HelpArticleDay>,
  today: string,
): HelpArticleEventEffect {
  const at = new Date(`${day}T00:00:00Z`).getTime();
  const span = (from: number, to: number) => {
    const out: HelpArticleDay[] = [];
    for (let i = from; i <= to; i++) {
      const d = utcDay(new Date(at + i * 86_400_000));
      if (d > today) break;
      out.push(byDay.get(d) ?? { day: d, views: 0, helpful: 0, notHelpful: 0 });
    }
    return out;
  };
  const before = span(-EFFECT_DAYS, -1);
  const beforeViews = average(before.map((d) => d.views));

  if (kind === "changelog") {
    const that = byDay.get(day)?.views ?? 0;
    if (that === 0 && beforeViews === 0) return { kind: "none" };
    return { kind: "views", before: beforeViews, after: that, sameDay: true };
  }

  // The day of the change itself is mixed, so it is left out.
  const after = span(1, EFFECT_DAYS);
  if (after.length < 2) return { kind: "soon" };

  const votes = (list: HelpArticleDay[]) => ({
    yes: list.reduce((sum, d) => sum + d.helpful, 0),
    no: list.reduce((sum, d) => sum + d.notHelpful, 0),
  });
  const votesBefore = votes(before);
  const votesAfter = votes(after);
  if (votesBefore.yes + votesBefore.no >= MIN_VOTES && votesAfter.yes + votesAfter.no >= MIN_VOTES) {
    const from = ratio(votesBefore.yes, votesBefore.no);
    const to = ratio(votesAfter.yes, votesAfter.no);
    if (Math.abs(to - from) >= 2) return { kind: "helpful", before: from, after: to };
  }

  const afterViews = average(after.map((d) => d.views));
  if (beforeViews === 0 && afterViews === 0) return { kind: "none" };
  const change = beforeViews === 0 ? 1 : Math.abs(afterViews - beforeViews) / beforeViews;
  if (change < 0.1) return { kind: "none" };
  return { kind: "views", before: beforeViews, after: afterViews, sameDay: false };
}

/** Whether a link points at the article, under its own address or a translation's. */
export function linksTo(href: string, slugs: string[]) {
  const path = href.split(/[?#]/)[0]!.replace(/\/+$/, "");
  return slugs.some((slug) => new RegExp(`/help/articles/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/[a-z]{2})?$`).test(path));
}

const names = (list: (string | null)[]) => {
  const unique = [...new Set(list.filter((name): name is string => Boolean(name)))];
  if (unique.length === 0) return null;
  if (unique.length <= 2) return `by ${unique.join(" and ")}`;
  return `by ${unique[0]} and ${unique.length - 1} others`;
};

/** Everything the analytics panel shows for one article. */
export async function getHelpArticleAnalytics(
  db: Db,
  workspaceId: string,
  article: { id: string; slug: string },
  days: HelpSeriesDays,
  access: HelpAnalyticsAccess,
): Promise<HelpArticleAnalytics> {
  const empty: HelpArticleAnalytics = {
    allowed: false,
    days,
    series: [],
    views: 0,
    previous: 0,
    helpful: 0,
    notHelpful: 0,
    events: [],
    searches: { allowed: access.searches, items: [] },
    rank: null,
    missingLocales: [],
  };
  if (!access.trends) return empty;

  // The period, the one before it for the change, and at least a week before for effects.
  const window = lastDays(Math.max(days * 2, days + EFFECT_DAYS));
  const period = window.slice(-days);
  const first = period[0]!;
  const today = period.at(-1)!;
  const since = new Date(`${first}T00:00:00Z`);

  const [rows, versions, translations, entries, translationSlugs, ranking, workspaceLocales] = await Promise.all([
    db
      .select({
        day: helpArticleDaily.day,
        views: helpArticleDaily.views,
        helpful: helpArticleDaily.helpful,
        notHelpful: helpArticleDaily.notHelpful,
      })
      .from(helpArticleDaily)
      .where(
        and(
          eq(helpArticleDaily.workspaceId, workspaceId),
          eq(helpArticleDaily.articleId, article.id),
          gte(helpArticleDaily.day, window[0]!),
        ),
      ) as Promise<{ day: string; views: number; helpful: number; notHelpful: number }[]>,
    db
      .select({
        id: helpArticleVersion.id,
        kind: helpArticleVersion.kind,
        createdAt: helpArticleVersion.createdAt,
        editor: user.name,
      })
      .from(helpArticleVersion)
      .leftJoin(user, eq(user.id, helpArticleVersion.editorId))
      .where(
        and(
          eq(helpArticleVersion.articleId, article.id),
          eq(helpArticleVersion.locale, HELP_ORIGINAL_LOCALE),
          gte(helpArticleVersion.createdAt, since),
        ),
      )
      .orderBy(desc(helpArticleVersion.createdAt)) as Promise<
      { id: string; kind: string; createdAt: Date; editor: string | null }[]
    >,
    db
      .select({
        locale: helpArticleTranslation.locale,
        status: helpArticleTranslation.status,
        createdAt: helpArticleTranslation.createdAt,
      })
      .from(helpArticleTranslation)
      .where(and(eq(helpArticleTranslation.articleId, article.id), gte(helpArticleTranslation.createdAt, since))) as Promise<
      { locale: string; status: string; createdAt: Date }[]
    >,
    db
      .select({
        id: changelogEntry.id,
        title: changelogEntry.title,
        content: changelogEntry.content,
        publishedAt: changelogEntry.publishedAt,
      })
      .from(changelogEntry)
      .innerJoin(board, eq(board.id, changelogEntry.boardId))
      .where(
        and(
          eq(board.workspaceId, workspaceId),
          eq(changelogEntry.status, "published"),
          isNotNull(changelogEntry.publishedAt),
          gte(changelogEntry.publishedAt, since),
        ),
      ) as Promise<{ id: string; title: string; content: unknown; publishedAt: Date }[]>,
    db
      .select({ slug: helpArticleTranslation.slug })
      .from(helpArticleTranslation)
      .where(and(eq(helpArticleTranslation.articleId, article.id), isNotNull(helpArticleTranslation.slug))) as Promise<
      { slug: string }[]
    >,
    db
      .select({ articleId: helpArticleDaily.articleId, views: sql<number>`sum(${helpArticleDaily.views})::int` })
      .from(helpArticleDaily)
      .where(and(eq(helpArticleDaily.workspaceId, workspaceId), gte(helpArticleDaily.day, first)))
      .groupBy(helpArticleDaily.articleId) as Promise<{ articleId: string; views: number }[]>,
    // Every article's languages, this one's included, to tell which it lacks.
    db
      .select({ articleId: helpArticleTranslation.articleId, locale: helpArticleTranslation.locale })
      .from(helpArticleTranslation)
      .innerJoin(helpArticle, eq(helpArticle.id, helpArticleTranslation.articleId))
      .where(eq(helpArticle.workspaceId, workspaceId)) as Promise<{ articleId: string; locale: string }[]>,
  ]);

  const byDay = new Map<string, HelpArticleDay>();
  for (const row of rows) {
    const day = dayOf(row.day);
    const entry = byDay.get(day) ?? { day, views: 0, helpful: 0, notHelpful: 0 };
    entry.views += n(row.views);
    entry.helpful += n(row.helpful);
    entry.notHelpful += n(row.notHelpful);
    byDay.set(day, entry);
  }
  const series = period.map((day) => byDay.get(day) ?? { day, views: 0, helpful: 0, notHelpful: 0 });
  const before = window.slice(-days * 2, -days);
  const sum = (list: HelpArticleDay[], key: "views" | "helpful" | "notHelpful") => list.reduce((total, d) => total + d[key], 0);

  const events: HelpArticleEvent[] = [];

  // Saves come in bursts, so a day's edits are one event, named for the biggest change that day.
  const editDays = new Map<string, typeof versions>();
  for (const version of versions) {
    const day = utcDay(new Date(version.createdAt));
    editDays.set(day, [...(editDays.get(day) ?? []), version]);
  }
  for (const [day, list] of editDays) {
    const kinds = new Set(list.map((v) => v.kind));
    const title = kinds.has("published")
      ? "Published"
      : kinds.has("restored")
        ? "Restored an earlier version"
        : kinds.has("created")
          ? "Written"
          : "Edited";
    events.push({
      id: `edit:${day}`,
      kind: "edit",
      day,
      title,
      detail: names(list.map((v) => v.editor)),
      versionId: list[0]!.id,
      effect: effectOf("edit", day, byDay, today),
    });
  }

  for (const translation of translations) {
    const day = utcDay(new Date(translation.createdAt));
    events.push({
      id: `translation:${translation.locale}`,
      kind: "translation",
      day,
      title: `Translated to ${helpLocale(translation.locale).english}`,
      detail: translation.status === "draft" ? "Still a draft" : null,
      locale: translation.locale,
      effect: effectOf("translation", day, byDay, today),
    });
  }

  const slugs = [article.slug, ...translationSlugs.map((t) => t.slug)];
  for (const entry of entries) {
    if (![...extractLinks(entry.content)].some((href) => linksTo(href, slugs))) continue;
    const day = utcDay(new Date(entry.publishedAt));
    events.push({
      id: `changelog:${entry.id}`,
      kind: "changelog",
      day,
      title: `Linked from “${entry.title}”`,
      detail: "In the changelog",
      entryId: entry.id,
      effect: effectOf("changelog", day, byDay, today),
    });
  }
  events.sort((a, b) => (a.day === b.day ? a.id.localeCompare(b.id) : a.day < b.day ? 1 : -1));

  const mine = n(ranking.find((row) => row.articleId === article.id)?.views);
  const rank =
    mine > 0
      ? { position: 1 + ranking.filter((row) => n(row.views) > mine).length, total: ranking.filter((row) => n(row.views) > 0).length }
      : null;

  const has = new Set(workspaceLocales.filter((row) => row.articleId === article.id).map((row) => row.locale));
  const used = new Map<string, number>();
  for (const row of workspaceLocales) {
    if (row.articleId === article.id || has.has(row.locale) || row.locale === HELP_ORIGINAL_LOCALE) continue;
    used.set(row.locale, (used.get(row.locale) ?? 0) + 1);
  }
  const missingLocales = [...used].sort((a, b) => b[1] - a[1]).map(([locale]) => locale);

  return {
    allowed: true,
    days,
    series,
    views: sum(series, "views"),
    previous: before.reduce((total, day) => total + (byDay.get(day)?.views ?? 0), 0),
    helpful: sum(series, "helpful"),
    notHelpful: sum(series, "notHelpful"),
    events,
    searches: {
      allowed: access.searches,
      items: access.searches ? await searchesFinding(db, workspaceId, article.id, first) : [],
    },
    rank,
    missingLocales,
  };
}

/** The period's most searched queries whose every word is in the article. */
async function searchesFinding(db: Db, workspaceId: string, articleId: string, since: string) {
  const [[text], queries] = await Promise.all([
    db
      .select({ title: helpArticle.title, searchText: helpArticle.searchText })
      .from(helpArticle)
      .where(eq(helpArticle.id, articleId))
      .limit(1) as Promise<{ title: string; searchText: string }[]>,
    db
      .select({ query: helpSearchDaily.query, count: sql<number>`sum(${helpSearchDaily.count})` })
      .from(helpSearchDaily)
      .where(
        and(
          eq(helpSearchDaily.workspaceId, workspaceId),
          inArray(helpSearchDaily.source, ["search", "ai"]),
          gte(helpSearchDaily.day, since),
        ),
      )
      .groupBy(helpSearchDaily.query)
      .orderBy(desc(sql`sum(${helpSearchDaily.count})`))
      .limit(300) as Promise<{ query: string; count: number }[]>,
  ]);
  if (!text) return [];
  const words = new Set(`${text.title} ${text.searchText}`.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
  const items: { query: string; count: number }[] = [];
  for (const row of queries) {
    const terms = helpQueryTerms(row.query);
    if (terms.length === 0 || !terms.every((term) => words.has(term))) continue;
    items.push({ query: row.query, count: n(row.count) });
    if (items.length >= SEARCH_LIMIT) break;
  }
  return items;
}
