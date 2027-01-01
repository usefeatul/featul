"use client";

import type { ReactElement, ReactNode } from "react";
import type { HelpArticleTrend } from "@featul/api/help/analytics";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@featul/ui/components/hover-card";
import { LockIcon } from "@/components/global/icons";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useHelpArticleTrends } from "@/hooks/useHelpTrends";
import { helpfulRatio, type HelpAdminArticle } from "../types";
import { Meter, helpfulColor } from "./bits";
import Pricing from "@/components/sidebar/pricing";
import { getPlanLimits, type PlanKey } from "@/lib/plan";

export const number = (value: number) => value.toLocaleString("en-US");

export const upClass = "text-[#448361] dark:text-[#6C9B7D]";
export const downClass = "text-[#C4554D] dark:text-[#E16F64]";
export const lineClass = "text-[#2383E2] dark:text-[#5B97BD]";

/** The last 30 days of one article, once loaded and if the plan includes them. */
export function useArticleTrend(workspaceSlug: string, articleId: string | undefined) {
  const { data } = useHelpArticleTrends(workspaceSlug);
  const known = Boolean(data);
  if (!data?.allowed || !articleId) return { known, allowed: Boolean(data?.allowed), days: data?.days ?? 30, trend: undefined };
  return { known, allowed: true, days: data.days, trend: data.articles[articleId] ?? emptyTrend(data.days) };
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
export function Sparkline({ values, className, stretch = false }: { values: number[]; className?: string; stretch?: boolean }) {
  const flat = values.every((value) => value === 0);
  const line = points(values, 48, 16)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  return (
    <svg aria-hidden viewBox="0 0 48 16" preserveAspectRatio={stretch ? "none" : undefined} className={cn("h-4 w-12 shrink-0 overflow-visible", flat ? notion.placeholder : lineClass, className)}>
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
  if (article.viewCount === 0) return <span className={notion.placeholder}>None</span>;
  if (!trend) return <span className="tabular-nums">{number(article.viewCount)}</span>;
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
  const { known, allowed, days, trend } = useArticleTrend(workspaceSlug, articleId);
  const allTime =
    viewCount === 0 ? <span className={notion.placeholder}>None</span> : <span className="tabular-nums">{number(viewCount)}</span>;
  if (!articleId) return <span className={cn("inline-flex", textClass)}>{allTime}</span>;
  const summary = trend && viewCount > 0 ? (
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
        aria-label={`Views: ${viewCount === 0 ? "none" : number(viewCount)}. Open analytics`}
        onClick={onOpen}
        className={buttonClass}
      >
        {summary}
      </button>
    );
  }
  // Until the plan is known, show the plain count rather than a tag that may vanish.
  if (!known) return <span className={cn("inline-flex", textClass)}>{allTime}</span>;
  return <LockedViews workspaceSlug={workspaceSlug} viewCount={viewCount} />;
}

/** A made-up rise for the locked line: it only hints at the shape of the real one. */
const sampleLine = [6, 8, 5, 9, 12, 10, 7, 11, 14, 12, 9, 13, 16, 12, 15, 18, 14, 19, 22, 25];
const blockClass = "rounded-[4px] bg-[#37352F]/[0.09] dark:bg-white/[0.12]";
export const starterClass = "text-[#4D7A1B] dark:text-[#8DBA52]";
const tagClass = "bg-[#4D7A1B]/10 dark:bg-[#8DBA52]/[0.14]";
const greenBlockClass = "bg-[#4D7A1B]/20 dark:bg-[#8DBA52]/[0.28]";

/** A property that opens the plans on click and shows what Starter adds on hover. */
export function LockedProperty({
  workspaceSlug,
  label,
  card,
  cardClassName,
  triggerClassName,
  wrapperClassName,
  bare = false,
  side = "bottom",
  align = "start",
  plan = "free",
  children,
}: {
  workspaceSlug: string;
  /** The workspace's plan now, for the plans it opens. */
  plan?: PlanKey;
  /** Read out after the value, saying what is locked. */
  label: string;
  card: ReactNode;
  cardClassName?: string;
  triggerClassName?: string;
  wrapperClassName?: string;
  /** Leave out the property's own button look, for a trigger styled from scratch. */
  bare?: boolean;
  side?: "top" | "bottom";
  align?: "start" | "end";
  children: ReactNode;
}) {
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <span className={wrapperClassName ?? "-mx-1.5 inline-flex min-w-0 max-w-[calc(100%+0.75rem)]"}>
          <Pricing
            slug={workspaceSlug}
            collapsed={false}
            plan={plan}
            triggerClassName={bare ? triggerClassName : cn(buttonClass, "mx-0 max-w-full", triggerClassName)}
          >
            {children}
            <span className="sr-only">. {label} View plans</span>
          </Pricing>
        </span>
      </HoverCardTrigger>
      <HoverCardContent
        side={side}
        align={align}
        className={cn("w-[232px]", notion.font, cardClassName)}
        innerClassName="flex flex-col gap-2.5 p-3"
      >
        {card}
      </HoverCardContent>
    </HoverCard>
  );
}

export function LockNote({ children }: { children: ReactNode }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs leading-4", notion.label)}>
      <LockIcon size={11} className={starterClass} />
      {children}
    </span>
  );
}

/** Views on a plan without analytics: the count, a faint line and a Starter tag that opens the plans. */
function LockedViews({ workspaceSlug, viewCount }: { workspaceSlug: string; viewCount: number }) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label="Views per day come with Starter."
      card={<ViewsTeaser />}
    >
      {viewCount === 0 ? (
        <span className={notion.placeholder}>None</span>
      ) : (
        <>
          <span className="tabular-nums">{number(viewCount)}</span>
          <span className={cn("-ml-1 shrink-0 whitespace-nowrap", notion.faint)}>all time</span>
        </>
      )}
      <Sparkline values={sampleLine} className={cn("max-sm:hidden", notion.placeholder)} />
      <StarterTag />
    </LockedProperty>
  );
}

/** The locked views card: the 30-day number and its change hidden over a grey line. */
function ViewsTeaser() {
  return (
    <>
      <span aria-hidden className="flex items-center gap-2">
        <span className={cn("h-3.5 w-[38px]", blockClass)} />
        <span className={cn("text-[13px] leading-[18px]", notion.label)}>in 30 days</span>
        <span className={cn("ml-auto flex items-center gap-[3px] text-xs font-semibold", starterClass)}>
          ↑<span className={cn("h-2.5 w-[22px] rounded-[3px]", greenBlockClass)} />
        </span>
      </span>
      <Sparkline values={sampleLine} stretch className={cn("h-8 w-full", notion.faint)} />
      <LockNote>Starter fills these in</LockNote>
    </>
  );
}

function StarterTag() {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-[5px] pr-[7px] pl-[5px] text-xs font-semibold",
        tagClass,
        starterClass,
      )}
    >
      <LockIcon size={11} />
      Starter
    </span>
  );
}

/** The table's Views heading on a plan without analytics: the name, a Starter tag and the locked views card. */
export function LockedViewsHeading({ workspaceSlug, children }: { workspaceSlug: string; children: ReactNode }) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label="Views per day for every article come with Starter."
      triggerClassName={cn("min-h-[26px] text-[13px] leading-4", notion.label)}
      card={<ViewsTeaser />}
    >
      {children}
      <StarterTag />
    </LockedProperty>
  );
}

/** One side of the locked before and after: a hidden share over a bar. */
function EditSide({ label, width, after = false }: { label: string; width: string; after?: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className={cn("text-xs leading-4", notion.faint)}>{label}</span>
      <span className={cn("h-3.5 w-[34px]", after ? cn("rounded-[4px]", greenBlockClass) : blockClass)} />
      <span className="flex h-1 overflow-hidden rounded-[999px] bg-[#37352F]/[0.08] dark:bg-white/[0.08]">
        <span
          className={cn(
            "h-full rounded-[999px]",
            after ? "bg-[#4D7A1B]/40 dark:bg-[#8DBA52]/45" : "bg-[#37352F]/[0.18] dark:bg-white/[0.22]",
          )}
          style={{ width }}
        />
      </span>
    </span>
  );
}

/** The locked Helpful card: the share before and after an edit, both hidden. */
function HelpfulTeaser({ title }: { title: string }) {
  return (
    <>
      <span className={cn("text-[13px] leading-[18px] font-medium", notion.text)}>{title}</span>
      <span aria-hidden className="flex items-center gap-2.5">
        <EditSide label="Before" width="55%" />
        <span className={cn("text-sm", notion.placeholder)}>→</span>
        <EditSide label="After" width="80%" after />
      </span>
      <LockNote>See if edits help, on Starter</LockNote>
    </>
  );
}

function LockTile() {
  return (
    <span className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-[5px]", tagClass, starterClass)}>
      <LockIcon size={11} />
    </span>
  );
}

/** The table's Helpful heading on a plan without analytics: the name and a lock, since Views already names Starter. */
export function LockedHelpfulHeading({ workspaceSlug, children }: { workspaceSlug: string; children: ReactNode }) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label="Whether your edits help comes with Starter."
      triggerClassName={cn("min-h-[26px] text-[13px] leading-4", notion.label)}
      cardClassName="w-[236px]"
      card={<HelpfulTeaser title="Before and after your edits" />}
    >
      {children}
      <LockTile />
    </LockedProperty>
  );
}

/** A blank chip at the end of a row's Helpful cell, where the change since the last edit would be. */
export function LockedHelpfulChange({ workspaceSlug, ratio }: { workspaceSlug: string; ratio: number }) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label="The change since the last edit comes with Starter."
      wrapperClassName="relative z-10 ml-auto inline-flex shrink-0"
      bare
      align="end"
      triggerClassName={cn(
        "group/chip inline-flex h-4 w-[26px] cursor-pointer items-center justify-center rounded-[4px] bg-[#37352F]/[0.06] transition-colors dark:bg-white/[0.06]",
        "hover:bg-[#4D7A1B]/10 focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#4D7A1B]/10 dark:hover:bg-[#8DBA52]/[0.14] dark:data-[state=open]:bg-[#8DBA52]/[0.14]",
        starterClass,
      )}
      cardClassName="w-[208px]"
      card={
        <>
          <span className={cn("text-[13px] leading-[18px] font-medium", notion.text)}>Since the last edit</span>
          <span className={cn("flex items-center gap-2 text-[13px] leading-[18px]", notion.text)}>
            <span aria-hidden className={cn("h-3.5 w-[30px]", blockClass)} />
            <span aria-hidden className={notion.placeholder}>→</span>
            <span className="tabular-nums">{ratio}%</span>
          </span>
          <LockNote>See if edits help, on Starter</LockNote>
        </>
      }
    >
      <LockIcon size={10} className="opacity-0 transition-opacity group-hover/chip:opacity-100 group-focus-visible/chip:opacity-100 group-data-[state=open]/chip:opacity-100" />
    </LockedProperty>
  );
}

/** The Status total on the free plan: how many articles are live out of the plan's cap, with what Starter allows. */
/** How full the published cap is: a count, a bar, and what Starter allows. */
function PublishedCapCard({ published, limit, note }: { published: number; limit: number; note: ReactNode }) {
  const more = getPlanLimits("starter").maxHelpArticles;
  const left = limit - published;
  return (
    <>
      <span className="flex items-baseline gap-1.5">
        <span className={cn("text-[13px] leading-[18px] font-medium tabular-nums", notion.text)}>
          {published} of {limit} published
        </span>
        <span className={cn("ml-auto text-xs leading-4 tabular-nums", notion.faint)}>{left > 0 ? `${left} left` : left === 0 ? "Full" : `${-left} over`}</span>
      </span>
      <span aria-hidden className="flex h-1 overflow-hidden rounded-[999px] bg-[#37352F]/[0.08] dark:bg-white/[0.08]">
        <span
          className="h-full rounded-[999px] bg-[#4D7A1B]/60 dark:bg-[#8DBA52]/70"
          style={{ width: `${Math.min(100, (published / limit) * 100)}%` }}
        />
      </span>
      <span className={cn("text-xs leading-4", notion.label)}>{note}</span>
      {more === null ? null : <LockNote>Starter publishes up to {more}</LockNote>}
    </>
  );
}

export function LockedPublishedTotal({
  workspaceSlug,
  published,
  children,
}: {
  workspaceSlug: string;
  /** Live articles across the whole help center, whatever the table shows. */
  published: number;
  /** The total's label. */
  children: ReactNode;
}) {
  const limit = getPlanLimits("free").maxHelpArticles;
  const more = getPlanLimits("starter").maxHelpArticles;
  if (limit === null) return null;
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label={`${published} of ${limit} articles published. Starter publishes up to ${more ?? "unlimited"}.`}
      side="top"
      triggerClassName={cn("min-h-[26px] gap-1.5 text-[13px] leading-4", notion.label)}
      card={<PublishedCapCard published={published} limit={limit} note="Drafts don't count." />}
    >
      {children}
      <span className="tabular-nums">
        <span className={notion.text}>{published}</span>
        <span className={notion.faint}>/{limit}</span>
      </span>
    </LockedProperty>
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
  const { known, allowed, trend, days } = useArticleTrend(workspaceSlug, articleId);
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
  const value = (
    <>
      <Meter value={ratio} color={helpfulColor(ratio)} className="w-16" />
      <span className="font-medium tabular-nums">{ratio}%</span>
      <span className={cn("tabular-nums", notion.label)}>
        {stats.helpfulCount} yes · {stats.notHelpfulCount} no
      </span>
    </>
  );
  if (articleId && known && !allowed) {
    // The Views row above already names Starter, so this row carries only the lock.
    return (
      <LockedProperty
        workspaceSlug={workspaceSlug}
        label="Whether your edits help comes with Starter."
        cardClassName="w-[236px]"
        card={<HelpfulTeaser title="Since your last edit" />}
      >
        {value}
        <LockTile />
      </LockedProperty>
    );
  }
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-2", textClass)}>
      {value}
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

/**
 * A draft's bar once the free plan's published articles are all used: says so before Publish
 * is tried, and opens the plans. Nothing below the cap.
 */
export function PublishCapTag({
  workspaceSlug,
  published,
  compact = false,
}: {
  workspaceSlug: string;
  published: number;
  /** The side peek's narrower bar: just the count, and only where there is room. */
  compact?: boolean;
}) {
  const limit = getPlanLimits("free").maxHelpArticles;
  const more = getPlanLimits("starter").maxHelpArticles;
  if (limit === null || published < limit) return null;
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label={`${published} of ${limit} articles published, so this one can't be published. Starter publishes up to ${more ?? "unlimited"}.`}
      align="end"
      bare
      wrapperClassName={compact ? "hidden shrink-0 xl:inline-flex" : "inline-flex shrink-0"}
      triggerClassName={cn(
        "mx-0.5 inline-flex h-6 shrink-0 cursor-pointer items-center gap-[5px] rounded-[6px] pr-2 pl-[7px] text-xs font-semibold whitespace-nowrap tabular-nums transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring",
        tagClass,
        starterClass,
      )}
      card={
        <PublishedCapCard published={published} limit={limit} note="This one stays a draft. Unpublish another to make room." />
      }
    >
      <LockIcon size={11} />
      <span>
        {published}/{limit}
      </span>
      <span className={compact ? "hidden 2xl:inline" : undefined}>published</span>
    </LockedProperty>
  );
}

/** How many collections the free plan holds; `null` if it ever has no cap. */
export const freeCollectionLimit = getPlanLimits("free").maxHelpCollections;

/**
 * The table's "New collection" row once the free plan's collections are all used: the same row,
 * faded, with a lock that opens the plans, and a card saying what is left.
 */
export function LockedNewCollection({
  workspaceSlug,
  collections,
  className,
  children,
}: {
  workspaceSlug: string;
  /** Collections the help center has. */
  collections: number;
  /** The row button's own look. */
  className: string;
  /** The row's icon and label. */
  children: ReactNode;
}) {
  const limit = freeCollectionLimit;
  const more = getPlanLimits("starter").maxHelpCollections;
  if (limit === null) return null;
  const left = limit - collections;
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label={`${collections} of ${limit} collections used. Starter has room for ${more ?? "unlimited"}.`}
      bare
      wrapperClassName="flex"
      triggerClassName={className}
      card={
        <>
          <span className="flex items-baseline gap-1.5">
            <span className={cn("text-[13px] leading-[18px] font-medium tabular-nums", notion.text)}>
              {collections} of {limit} collections
            </span>
            <span className={cn("ml-auto text-xs leading-4 tabular-nums", notion.faint)}>
              {left > 0 ? `${left} left` : left === 0 ? "Full" : `${-left} over`}
            </span>
          </span>
          <span aria-hidden className="flex gap-[3px]">
            {Array.from({ length: limit }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "h-1 flex-1 rounded-[999px]",
                  index < collections ? "bg-[#4D7A1B]/60 dark:bg-[#8DBA52]/70" : "bg-[#37352F]/[0.08] dark:bg-white/[0.08]",
                )}
              />
            ))}
          </span>
          <span className={cn("text-xs leading-4", notion.label)}>Articles can still go in any of them, or in no collection.</span>
          {more === null ? null : <LockNote>Starter has room for {more}</LockNote>}
        </>
      }
    >
      {children}
      <CountLockTag count={collections} limit={limit} />
    </LockedProperty>
  );
}

function LockTag({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-[5px] pr-[7px] pl-[5px] text-xs font-semibold tabular-nums",
        tagClass,
        starterClass,
        className,
      )}
    >
      <LockIcon size={11} />
      {children}
    </span>
  );
}

/** A green lock with a count against a cap, as in "5/5". */
export function CountLockTag({ count, limit, className }: { count: number; limit: number; className?: string }) {
  return (
    <LockTag className={className}>
      {count}/{limit}
    </LockTag>
  );
}

/** A green lock saying "Full". */
export function FullLockTag({ className }: { className?: string }) {
  return <LockTag className={className}>Full</LockTag>;
}

/** Whether the free plan's published articles are all used, so a draft can't go live. */
export function publishFull(published: number) {
  const limit = getPlanLimits("free").maxHelpArticles;
  return limit !== null && published >= limit;
}

/** Shows the published cap beside a locked Published option on hover. */
export function PublishFullHover({ published, children }: { published: number; children: ReactElement }) {
  const limit = getPlanLimits("free").maxHelpArticles;
  if (limit === null) return children;
  return (
    <HoverCard>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="right"
        align="start"
        className={cn("w-[232px]", notion.font)}
        innerClassName="flex flex-col gap-2.5 p-3"
      >
        <PublishedCapCard published={published} limit={limit} note="This one stays a draft. Unpublish another to make room." />
      </HoverCardContent>
    </HoverCard>
  );
}
