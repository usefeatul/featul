"use client";

import Link from "next/link";
import type { HelpArticleTrend } from "@featul/api/help/analytics";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useHelpArticleTrends } from "@/hooks/useHelpTrends";
import { helpfulRatio, type HelpAdminArticle } from "../types";
import { Meter, helpfulColor } from "./bits";

export const number = (value: number) => value.toLocaleString("en-US");

export const upClass = "text-[#448361] dark:text-[#6C9B7D]";
export const downClass = "text-[#C4554D] dark:text-[#E16F64]";
export const lineClass = "text-[#2383E2] dark:text-[#5B97BD]";

/** The last 30 days of one article, once loaded and if the plan includes them. */
export function useArticleTrend(workspaceSlug: string, articleId: string | undefined) {
  const { data } = useHelpArticleTrends(workspaceSlug);
  if (!data?.allowed || !articleId) return { allowed: Boolean(data?.allowed), days: data?.days ?? 30, trend: undefined };
  return { allowed: true, days: data.days, trend: data.articles[articleId] ?? emptyTrend(data.days) };
}

export function emptyTrend(days: number): HelpArticleTrend {
  return { daily: Array.from({ length: days }, () => 0), views: 0, previous: 0, helpful: 0, notHelpful: 0 };
}

/** Points for a line across `width` by `height`, with room for the stroke at the edges. */
export function points(values: number[], width: number, height: number, pad = 1.5) {
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  return values.map((value, i) => [pad + i * step, height - pad - (value / max) * (height - pad * 2)] as const);
}

/** A small line of views per day, oldest on the left. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const flat = values.every((value) => value === 0);
  const line = points(values, 48, 16)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  return (
    <svg aria-hidden viewBox="0 0 48 16" className={cn("h-4 w-12 shrink-0 overflow-visible", flat ? notion.placeholder : lineClass, className)}>
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** "↑ 18%" against the period before; nothing when there is nothing to compare with. */
export function Change({ now, before, className }: { now: number; before: number; className?: string }) {
  if (before === 0) return <span className={className} />;
  const change = Math.round(((now - before) / before) * 100);
  return (
    <span
      title={`${number(before)} the period before`}
      className={cn("tabular-nums whitespace-nowrap", change > 0 ? upClass : change < 0 ? downClass : notion.faint, className)}
    >
      {change > 0 ? "↑ " : change < 0 ? "↓ " : ""}
      {Math.abs(change)}%
    </span>
  );
}

/** The table's Views cell: recent views, their line and the change, or all-time views on plans without trends. */
export function ViewsCell({ article, trend }: { article: HelpAdminArticle; trend?: HelpArticleTrend }) {
  if (!trend) {
    if (article.viewCount === 0 && article.status !== "published") return <span className={notion.placeholder}>–</span>;
    return <span className="tabular-nums">{number(article.viewCount)}</span>;
  }
  return (
    <span className="flex items-center gap-2" title={`${number(article.viewCount)} views all time`}>
      <span className={cn("w-11 shrink-0 text-right tabular-nums", trend.views === 0 && notion.placeholder)}>{number(trend.views)}</span>
      <Sparkline values={trend.daily} />
      <Change now={trend.views} before={trend.previous} className="text-xs" />
    </span>
  );
}

const textClass = cn("text-sm leading-[18px]", notion.text);
const buttonClass = cn(
  "-mx-1.5 inline-flex min-h-[30px] min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-[4px] px-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#37352F]/[0.06] dark:data-[state=open]:bg-white/[0.055]",
  notion.hover,
  textClass,
);

/** The Views property: recent views with their line, opening the article's analytics. */
export function ViewsProperty({
  workspaceSlug,
  articleId,
  viewCount,
  onOpen,
}: {
  workspaceSlug: string;
  /** Unset until a new article is first saved. */
  articleId?: string;
  viewCount: number;
  /** Opens the analytics panel; unset where there is none, such as while the article loads. */
  onOpen?: () => void;
}) {
  const { allowed, days, trend } = useArticleTrend(workspaceSlug, articleId);
  const allTime = <span className="tabular-nums">{number(viewCount)}</span>;
  if (!articleId) return <span className={cn("inline-flex", textClass)}>{allTime}</span>;
  const summary = trend ? (
    <>
      <span className="font-medium tabular-nums">{number(trend.views)}</span>
      <span className={notion.label}>in {days} days</span>
      <Sparkline values={trend.daily} className="w-16" />
      <Change now={trend.views} before={trend.previous} className="text-[13px]" />
      <span className={cn("truncate max-sm:hidden", notion.faint)}>· {number(viewCount)} all time</span>
    </>
  ) : (
    allTime
  );
  if (allowed) {
    if (!onOpen) return <span className={cn("inline-flex min-w-0 items-center gap-2", textClass)}>{summary}</span>;
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Views: ${number(viewCount)}. Open analytics`}
        onClick={onOpen}
        className={buttonClass}
      >
        {summary}
      </button>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Views: ${number(viewCount)}. Show views per day`} className={buttonClass}>
          {summary}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("w-[360px] max-w-[calc(100vw-2rem)]", notion.font)}>
        <div className="flex flex-col gap-1 text-sm">
          <p className={cn("m-0 font-medium", notion.text)}>{number(viewCount)} views all time</p>
          <p className={cn("m-0", notion.label)}>
            Views per day and how they change come with help center analytics.{" "}
            <Link href={`/workspaces/${workspaceSlug}/settings/billing`} className={notion.link}>
              View plans
            </Link>
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** "Dec 16", read in UTC like the days it labels. */
export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** The Helpful property: the share of yes votes, the votes themselves, and the share before the last 30 days. */
export function HelpfulProperty({
  workspaceSlug,
  articleId,
  stats,
}: {
  workspaceSlug: string;
  articleId?: string;
  stats: Pick<HelpAdminArticle, "helpfulCount" | "notHelpfulCount">;
}) {
  const { trend, days } = useArticleTrend(workspaceSlug, articleId);
  const ratio = helpfulRatio(stats);
  if (ratio === null) return <span className={cn("inline-flex", textClass, notion.placeholder)}>No votes</span>;
  // What it was before the recent votes, when there were votes both before and since.
  const before = trend
    ? helpfulRatio({
        helpfulCount: stats.helpfulCount - trend.helpful,
        notHelpfulCount: stats.notHelpfulCount - trend.notHelpful,
      })
    : null;
  const recent = trend ? trend.helpful + trend.notHelpful : 0;
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-2", textClass)}>
      <Meter value={ratio} color={helpfulColor(ratio)} className="w-16" />
      <span className="font-medium tabular-nums">{ratio}%</span>
      <span className={cn("tabular-nums", notion.label)}>
        {stats.helpfulCount} yes · {stats.notHelpfulCount} no
      </span>
      {before !== null && recent > 0 && before !== ratio ? (
        <span className={cn("tabular-nums", notion.faint)} title={`Before the last ${days} days`}>
          · was {before}%
        </span>
      ) : null}
    </span>
  );
}

/** The totals under the table, like Notion's Calculate row. */
export function totalsOf(articles: HelpAdminArticle[], trends?: Record<string, HelpArticleTrend>) {
  let views = 0;
  let previous = 0;
  let helpful = 0;
  let notHelpful = 0;
  for (const article of articles) {
    const trend = trends?.[article.id];
    views += trends ? (trend?.views ?? 0) : article.viewCount;
    previous += trend?.previous ?? 0;
    helpful += article.helpfulCount;
    notHelpful += article.notHelpfulCount;
  }
  return { count: articles.length, views, previous, helpful: helpfulRatio({ helpfulCount: helpful, notHelpfulCount: notHelpful }), votes: helpful + notHelpful };
}
