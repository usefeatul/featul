import { and, eq, gte } from "drizzle-orm";
import { helpArticleDaily } from "@featul/db";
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

export type HelpArticleSeries = {
  allowed: boolean;
  days: number;
  series: { day: string; views: number }[];
  views: number;
  previous: number;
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

/** One article's views per day, for the chart behind its Views property. */
export async function getHelpArticleSeries(
  db: Db,
  workspaceId: string,
  articleId: string,
  days: HelpSeriesDays,
  allowed: boolean,
): Promise<HelpArticleSeries> {
  if (!allowed) return { allowed, days, series: [], views: 0, previous: 0 };

  const window = lastDays(days * 2);
  const period = window.slice(days);
  const rows: { day: string; views: number }[] = await db
    .select({ day: helpArticleDaily.day, views: helpArticleDaily.views })
    .from(helpArticleDaily)
    .where(
      and(
        eq(helpArticleDaily.workspaceId, workspaceId),
        eq(helpArticleDaily.articleId, articleId),
        gte(helpArticleDaily.day, window[0]!),
      ),
    );
  const byDay = new Map(rows.map((row) => [dayOf(row.day), n(row.views)]));
  const series = period.map((day) => ({ day, views: byDay.get(day) ?? 0 }));
  const views = series.reduce((sum, d) => sum + d.views, 0);
  const previous = window.slice(0, days).reduce((sum, day) => sum + (byDay.get(day) ?? 0), 0);
  return { allowed, days, series, views, previous };
}
