"use client";

import React from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { HelpSearchGap, HelpSearchGapsPayload } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { AnalyticsIcon, CaretDownIcon, Copy, LockIcon, SearchIcon, WriteIcon } from "@/components/global/icons";
import { Tag, textActionClass } from "@/components/global/peek/blocks";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CalendarPropIcon, StatusPropIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { Meter } from "../notion/bits";
import { Change, dayLabel, number, starterClass } from "../notion/trends";
import { Property, Section } from "../notion/analytics";
import { DayBars, Moment, MomentDetail, NextStep, StepRow, longDay, type Glyph, type Tone } from "../notion/moments";
import StatusIcon from "@/components/requests/StatusIcon";
import { statusLabel } from "@/lib/roadmap";
import Pricing from "@/components/sidebar/pricing";
import { useWorkspacePlan } from "@/hooks/useWorkspacePlan";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, HiddenTable, InsightHead, InsightTable, primaryToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, daysSince, editArticleHref, newArticleHref, failed, relativeDay, useInsight } from "./data";
import {
  DismissStep,
  DraftStep,
  GapStatusChip,
  GapStatusPicker,
  PointStep,
  decisionMoment,
  reasonLabel,
  useClosestArticles,
  useGapActions,
} from "./gap-actions";

/** How far back searches are counted. */
const WINDOW_DAYS = 90;

const times = (count: number) => `${count} ${count === 1 ? "search" : "searches"}`;

const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];

type GapDay = { day: string; search: number; ai: number };

/** Each day of the last `days`, oldest first and ending today, with the gap's searches that day. */
function seriesOf(gap: HelpSearchGap, days: number, offset = 0): GapDay[] {
  const byDay = new Map(gap.days.map((day) => [day.day, day]));
  return Array.from({ length: days }, (_, index) => {
    const day = new Date(Date.now() - (days - 1 - index + offset) * 86_400_000).toISOString().slice(0, 10);
    const found = byDay.get(day);
    return { day, search: found?.search ?? 0, ai: found?.ai ?? 0 };
  });
}

const sum = (days: GapDay[]) => days.reduce((total, day) => total + day.search + day.ai, 0);

/** What stands out in a gap's days, newest first (Paper "Combined A" timeline). */
function gapMoments(gap: HelpSearchGap, series: GapDay[], days: Period) {
  const moments: { key: string; glyph: Glyph; tone: Tone; title: string; detail: string }[] = [];
  const decided = decisionMoment(gap, relativeDay);
  if (decided) moments.push(decided);
  const window = seriesOf(gap, WINDOW_DAYS);
  const searched = window.map((day) => day.search + day.ai > 0);
  const firstAt = searched.indexOf(true);

  const quiet = daysSince(gap.lastDay);
  if (quiet >= 2) {
    // The longest run without a search between the first search and the last.
    let longest = 0;
    let run = 0;
    for (let index = Math.max(firstAt, 0); index < searched.length - quiet; index++) {
      run = searched[index] ? 0 : run + 1;
      longest = Math.max(longest, run);
    }
    moments.push({
      key: "quiet",
      glyph: "moon",
      tone: "gray",
      title: `Quiet since ${dayLabel(gap.lastDay)}`,
      detail: `No searches for ${quiet} days${quiet > longest ? `, its longest quiet stretch in ${WINDOW_DAYS} days` : ""}.`,
    });
  }

  const count = sum(series);
  const totals = series.map((day) => day.search + day.ai);
  const peak = Math.max(0, ...totals);
  const peakAt = totals.indexOf(peak);
  const usual = series.length > 1 ? (count - peak) / (series.length - 1) : 0;
  if (peak >= 3 && (usual === 0 || peak / usual >= 2)) {
    const ratio = usual > 0 ? peak / usual : 0;
    moments.push({
      key: "peak",
      glyph: "rise",
      tone: "blue",
      title: `Peaked at ${peak} on ${longDay(series[peakAt]!.day)}`,
      detail:
        usual === 0
          ? `The only day it was searched in the last ${days} days.`
          : ratio < 2.5
            ? "About twice its usual day."
            : `About ${Math.round(ratio)} times its usual day.`,
    });
  }

  const ai = series.reduce((total, day) => total + day.ai, 0);
  if (ai > 0) {
    moments.push({
      key: "ai",
      glyph: "sparkle",
      tone: "purple",
      title: `Asked through Ask AI ${ai === 1 ? "once" : `${ai} times`}`,
      detail: `${ai} of the ${number(count)} ${count === 1 ? "search" : "searches"} in the last ${days} days came through Ask AI.`,
    });
  }

  if (firstAt >= 0) {
    const on = searched.filter(Boolean).length;
    const first = window[firstAt]!.day;
    moments.push(
      firstAt > 0
        ? {
            key: "first",
            glyph: "flag",
            tone: "gray",
            title: `First searched ${dayLabel(first)}`,
            detail: `Searched on ${on} of the ${WINDOW_DAYS - firstAt} days since.`,
          }
        : {
            // Searched on the first day kept, so it may well go back further.
            key: "first",
            glyph: "flag",
            tone: "gray",
            title: `Searched since ${dayLabel(first)} or earlier`,
            detail: `On ${on} of the last ${WINDOW_DAYS} days.`,
          },
    );
  }
  return moments;
}

const SEARCH_BAR = "bg-[#2383E2] dark:bg-[#5B97BD]";
const AI_BAR = "bg-[#9A6DD7]";

/** A gap in the side peek, laid out like the article analytics panel (Paper "Combined A · Flat card"). */
function GapPeek({
  slug,
  gap,
  rank,
  total,
  controls,
}: {
  slug: string;
  gap: HelpSearchGap;
  /** Its place among the gaps, most searched first. */
  rank: number | null;
  total: number;
  controls: PeekControls;
}) {
  const { set } = useGapActions(slug);
  const { terms, articles } = useClosestArticles(slug, gap.query);
  const closest = articles[0]?.shared ? articles[0] : undefined;
  const pointed = gap.status === "answered" ? gap.decision?.article : null;
  const [days, setDays] = React.useState<Period>(30);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [hover, setHover] = React.useState<number | null>(null);
  const series = seriesOf(gap, days);
  const count = sum(series);
  // The server keeps 90 days, so only the shorter periods have a period before to compare with.
  const before = days * 2 <= WINDOW_DAYS ? sum(seriesOf(gap, days, days)) : 0;
  const search = series.reduce((total, day) => total + day.search, 0);
  const ai = series.reduce((total, day) => total + day.ai, 0);
  const searchedDays = series.filter((day) => day.search + day.ai > 0).length;
  // The first search, as the timeline counts it: unset when it was on the first day kept, as it may go back further.
  const window = seriesOf(gap, WINDOW_DAYS);
  const firstAt = window.findIndex((day) => day.search + day.ai > 0);
  const first = firstAt > 0 ? window[firstAt]!.day : undefined;

  const totals = series.map((day) => day.search + day.ai);
  const peakAt = count > 0 ? totals.indexOf(Math.max(...totals)) : null;
  const active = hover ?? peakAt;
  const shown = active === null ? undefined : series[active];
  const moments = gapMoments(gap, series, days);
  const together = gap.similar.reduce((sum, other) => sum + other.count, gap.count);

  return (
    <InsightPeek
      label="Search gap"
      controls={controls}
      title={gap.query}
      actions={
        <Link href={newArticleHref(slug, gap.query)} className={textActionClass}>
          Write article
        </Link>
      }
      menu={[{ label: "Copy search", icon: <Copy className="size-4" />, copy: gap.query }]}
    >
      <dl className={cn("m-0 flex flex-col", notion.font)}>
        <Property label="Period">
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <button type="button" className={cn("-mx-1.5 flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5", notion.hover)}>
                Last {days} days
                <CaretDownIcon className={cn("size-3", notion.faint)} />
              </button>
            </PopoverTrigger>
            <PopoverContent list align="start" className="w-fit min-w-0">
              <PopoverList>
                {PERIODS.map((option) => (
                  <PopoverListItem
                    key={option}
                    role="menuitemradio"
                    aria-checked={option === days}
                    onClick={() => {
                      setDays(option);
                      setPickerOpen(false);
                    }}
                  >
                    Last {option} days
                    {option === days ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
                  </PopoverListItem>
                ))}
              </PopoverList>
            </PopoverContent>
          </Popover>
        </Property>
        <Property label="Searches">
          {count === 0 ? (
            <span className={notion.placeholder}>None in {days} days</span>
          ) : (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-semibold tabular-nums">{number(count)}</span>
              <Change now={count} before={before} className="text-[13px]" />
              {before > 0 ? <span className={cn("truncate", notion.faint)}>on the {days} days before</span> : null}
            </span>
          )}
        </Property>
        <Property label="Days searched">
          <span className="tabular-nums">
            {searchedDays} of {days} days
          </span>
        </Property>
        <Property label="Last searched">
          <span className="flex min-w-0 items-center gap-2">
            {relativeDay(gap.lastDay)}
            {first && first !== gap.lastDay ? <span className={cn("truncate", notion.faint)}>first {dayLabel(first)}</span> : null}
          </span>
        </Property>
        {rank ? (
          <Property label="Rank">
            <span className="tabular-nums">
              #{rank} of {total} open {total === 1 ? "gap" : "gaps"}
            </span>
          </Property>
        ) : null}
        <Property label="Asked through">
          <span className="flex flex-wrap items-center gap-1.5">
            {search > 0 ? <Tag className={notionChip.gray.chip}>Search · {number(search)}</Tag> : null}
            {ai > 0 ? <Tag className={notionChip.purple.chip}>Ask AI · {number(ai)}</Tag> : null}
            {search + ai === 0 ? <span className={notion.placeholder}>–</span> : null}
          </span>
        </Property>
        <Property label="Status">
          <span className="flex min-w-0 items-center gap-2">
            <GapStatusPicker slug={slug} gap={gap} />
            {gap.status === "dismissed" && reasonLabel(gap.decision?.reason) ? (
              <span className={cn("truncate", notion.faint)}>{reasonLabel(gap.decision?.reason)}</span>
            ) : null}
          </span>
        </Property>
        <Property label="Articles found">
          {pointed ? (
            <span className="flex min-w-0 items-center gap-2">
              <Link href={editArticleHref(slug, pointed.id)} className={cn("min-w-0 truncate underline decoration-current/30 underline-offset-[3px]", notion.text)}>
                {pointed.title}
              </Link>
              {gap.decision ? <span className={cn("shrink-0", notion.faint)}>pointed {relativeDay(gap.decision.at.slice(0, 10)).toLowerCase()}</span> : null}
            </span>
          ) : (
            <span className={notion.placeholder}>None</span>
          )}
        </Property>
      </dl>

      <div className={cn("border-t", notion.divider)} />

      <div className={notion.font}>
        <DayBars
          bars={series.map((day) => ({
            day: day.day,
            parts: [
              { value: day.search, className: SEARCH_BAR },
              { value: day.ai, className: AI_BAR },
            ],
          }))}
          active={active}
          onHover={setHover}
          label={`${times(count)} over the last ${days} days`}
          head={
            shown ? (
              <>
                <span className={cn("font-semibold", notion.text)}>{longDay(shown.day)}</span> · {shown.search} search
                {shown.ai ? ` · ${shown.ai} Ask AI` : ""}
              </>
            ) : (
              `No searches in the last ${days} days`
            )
          }
          legend={[
            { label: "Search", className: SEARCH_BAR },
            { label: "Ask AI", className: AI_BAR },
          ]}
        />

        {moments.length ? (
          <ol className="m-0 mt-4 flex list-none flex-col p-0">
            {moments.map((moment) => (
              <Moment key={moment.key} glyph={moment.glyph} tone={moment.tone} title={moment.title}>
                <MomentDetail>{moment.detail}</MomentDetail>
              </Moment>
            ))}
          </ol>
        ) : null}

        <NextStep>
          {gap.status === "open" ? (
            <>
              <DraftStep slug={slug} gap={gap} />
              <PointStep
                slug={slug}
                gap={gap}
                title="Point to an article"
                reason={
                  closest ? (
                    <>
                      {closest.article.title} has {closest.shared} of its {terms.length} {terms.length === 1 ? "word" : "words"}
                    </>
                  ) : (
                    "Pick the article that answers it"
                  )
                }
              />
              <DismissStep slug={slug} gap={gap} onDone={controls.onNext} />
            </>
          ) : gap.status === "answered" && pointed ? (
            <>
              <StepRow
                glyph="doc"
                tone="green"
                title="Open the article"
                reason={pointed.collectionName ? `${pointed.title} in ${pointed.collectionName}` : pointed.title}
                href={editArticleHref(slug, pointed.id)}
              />
              <PointStep slug={slug} gap={gap} title="Point to another article" reason="Searches for it show the one you pick" />
              <StepRow
                glyph="reopen"
                tone="gray"
                title="Move it back to Open"
                reason="List it in Search gaps again"
                onClick={() => void set(gap, { status: "open" })}
              />
            </>
          ) : (
            <>
              <StepRow
                glyph="reopen"
                tone="gray"
                title="Move it back to Open"
                reason="List it in Search gaps again"
                onClick={() => void set(gap, { status: "open" })}
              />
              <PointStep slug={slug} gap={gap} title="Point to an article" reason="Pick the article that answers it" />
            </>
          )}
        </NextStep>

        {gap.requests.length ? (
          <Section title="Requests that mention it" count={gap.requests.length} initiallyOpen>
            <ul className="m-0 flex list-none flex-col p-0">
              {gap.requests.map((request) => (
                <li key={request.id}>
                  <Link
                    href={`/workspaces/${slug}/requests/${request.slug}`}
                    className={cn("-mx-1.5 flex h-[34px] items-center gap-2.5 rounded-[4px] px-1.5 text-sm", notion.hover)}
                  >
                    <StatusIcon status={request.status ?? "pending"} className="size-3.5 shrink-0" />
                    <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{request.title}</span>
                    <span className={cn("shrink-0 text-[13px]", notion.label)}>{statusLabel(request.status ?? "pending")}</span>
                    <span className={cn("w-11 shrink-0 text-right text-[13px] tabular-nums", notion.label)}>▲ {request.votes}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {gap.similar.length ? (
          <Section title="Similar searches" count={gap.similar.length} initiallyOpen>
            <ul className="m-0 flex list-none flex-col p-0">
              {gap.similar.map((other) => (
                <li key={other.query} className="flex h-8 items-center gap-2.5 text-sm">
                  <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />
                  <span className={cn("min-w-0 flex-1 truncate", notion.text)}>“{other.query}”</span>
                  <span className={cn("tabular-nums", notion.label)}>{number(other.count)}</span>
                </li>
              ))}
            </ul>
            <p className={cn("m-0 pt-1 text-[13px]", notion.faint)}>
              With this one, {number(together)} searches for these words found nothing in {WINDOW_DAYS} days.
            </p>
          </Section>
        ) : null}
      </div>
    </InsightPeek>
  );
}

/** A gap's status in the table: the chip, or for an answered gap the article it points to. */
function StatusCell({ gap }: { gap: HelpSearchGap }) {
  const article = gap.status === "answered" ? gap.decision?.article : null;
  if (article) {
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 shrink-0 text-[#448361] dark:text-[#6C9B7D]">
          <path fill="currentColor" d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6Zm2 16H8v-2h8v2Zm0-4H8v-2h8v2Zm-3-5V3.5L18.5 9H13Z" />
        </svg>
        <span className="min-w-0 truncate text-[#1C3829] dark:text-[#C9E3D3]">{article.title}</span>
      </span>
    );
  }
  const reason = gap.status === "dismissed" ? reasonLabel(gap.decision?.reason) : undefined;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <GapStatusChip status={gap.status} />
      {reason ? <span className={cn("min-w-0 truncate text-[13px]", notion.faint)}>{reason}</span> : null}
    </span>
  );
}

const SEARCH_COLUMN = { label: "Search", Icon: SearchIcon };
const STATUS_COLUMN = { label: "Status", Icon: StatusPropIcon, className: "peek-fold hidden w-[220px] shrink-0 md:flex" };
const GAP_COLUMNS = [
  { label: "Searches", Icon: AnalyticsIcon, className: "flex w-[120px] shrink-0 sm:w-[170px]" },
  { label: "Last searched", Icon: CalendarPropIcon, className: "peek-fold hidden w-[140px] shrink-0 sm:flex" },
];

/** Widths for the bars that stand in for hidden words; set by row, so they say nothing about the words. */
const HIDDEN_WIDTHS = [44, 30, 38, 24, 34, 28, 40, 26];

export default function SearchGaps({ workspaceSlug }: { workspaceSlug: string }) {
  const plan = useWorkspacePlan(workspaceSlug);
  const [plansOpen, setPlansOpen] = React.useState(false);
  const query = useInsight<HelpSearchGapsPayload>(workspaceSlug, "gaps", () =>
    client.help.searchGaps.$get({ slug: workspaceSlug }),
  );
  const items = query.data?.items ?? [];
  const action = (
    <Link href={`/workspaces/${workspaceSlug}/help/new`} className={primaryToolClass}>
      New article
    </Link>
  );

  // Free and Starter (Paper "Gaps 3"): the workspace's real gaps, busiest first, with the
  // words held back by the server; counts and dates show, and the footer offers the plan.
  const hidden = query.data?.allowed === false ? query.data.hidden : undefined;
  if (hidden && hidden.total > 0) {
    const busiest = Math.max(...hidden.rows.map((gap) => gap.count));
    return (
      <>
        <InsightHead title="Search gaps" action={action} />
        <HiddenTable
          column={SEARCH_COLUMN}
          columns={GAP_COLUMNS}
          rows={hidden.rows.map((gap, index) => ({
            key: String(index),
            title: (
              <span
                role="img"
                aria-label="Search hidden on this plan"
                className="h-2.5 rounded-[999px] bg-[#37352F]/[0.09] dark:bg-white/[0.09]"
                style={{ width: `${HIDDEN_WIDTHS[index % HIDDEN_WIDTHS.length]}%` }}
              />
            ),
            icon: <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />,
            cells: [
              <span key="count" className="flex items-center gap-2.5 tabular-nums">
                <Meter value={Math.round((gap.count / busiest) * 100)} color="bg-[#4D7A1B] dark:bg-[#8DBA52]" className="w-[90px]" />
                {gap.count}
              </span>,
              <span key="last" className={cn("truncate", notion.label)}>{relativeDay(gap.lastDay)}</span>,
            ],
          }))}
          footer={
            <>
              <LockIcon size={12} className={cn("shrink-0", starterClass)} />
              <span className={notion.label}>
                <span className={cn("font-semibold", notion.text)}>
                  {hidden.total.toLocaleString("en-US")} {hidden.total === 1 ? "search" : "searches"} found nothing
                </span>{" "}
                in the last {WINDOW_DAYS} days. See what people typed with Professional.
              </span>
              <button type="button" onClick={() => setPlansOpen(true)} className={cn("cursor-pointer font-medium hover:underline", starterClass)}>
                See plans
              </button>
            </>
          }
        />
        <Pricing slug={workspaceSlug} collapsed={false} plan={plan} open={plansOpen} onOpenChange={setPlansOpen} />
      </>
    );
  }

  if (!query.data || items.length === 0) {
    return (
      <>
        <InsightHead title="Search gaps" action={action} />
        {!query.data ? (
          failed(query, "searchGaps")
        ) : (
          <Empty
            illustration="searchGaps"
            title="No empty searches"
            description="Every search in the last 90 days found at least one article."
          />
        )}
      </>
    );
  }

  const most = Math.max(...items.map((gap) => gap.count));
  const open = items.filter((gap) => gap.status === "open");
  const answered = items.filter((gap) => gap.status === "answered");
  const dismissed = items.filter((gap) => gap.status === "dismissed");
  const monthAgo = Date.now() - 30 * 86_400_000;
  const answeredThisMonth = answered.filter((gap) => gap.decision && Date.parse(gap.decision.at) >= monthAgo).length;
  const row = (gap: HelpSearchGap): InsightRow => ({
    key: gap.query,
    title: gap.query,
    icon: <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />,
    href: newArticleHref(workspaceSlug, gap.query),
    action: { label: "Write", Icon: WriteIcon, href: newArticleHref(workspaceSlug, gap.query) },
    cells: [
      <StatusCell key="status" gap={gap} />,
      <span key="count" className="flex items-center gap-2.5 tabular-nums">
        <Meter value={Math.round((gap.count / most) * 100)} color="bg-[#529CCA]" className="peek-fold w-[90px]" />
        {gap.count}
      </span>,
      <span key="last" className={cn("truncate", notion.label)}>{relativeDay(gap.lastDay)}</span>,
    ],
    sort: { recent: Date.parse(gap.lastDay) },
  });

  return (
    <InsightTable
      title="Search gaps"
      action={action}
      column={SEARCH_COLUMN}
      columns={[STATUS_COLUMN, ...GAP_COLUMNS]}
      sorts={[
        { id: "default", label: "Most searched" },
        { id: "recent", label: "Last searched" },
      ]}
      groups={[
        { key: "open", label: "Open", color: "yellow", position: "open", rows: open.map(row) },
        { key: "answered", label: "Answered", color: "green", position: "answered", rows: answered.map(row) },
        {
          key: "dismissed",
          label: "Dismissed",
          color: "gray",
          position: "dismissed",
          rows: dismissed.map(row),
          folded: true,
          summary:
            dismissed.length > 2
              ? `${dismissed.slice(0, 2).map((gap) => gap.query).join(", ")} and ${dismissed.length - 2} more`
              : dismissed.map((gap) => gap.query).join(", "),
        },
      ]}
      footer={
        <>
          <FooterCount label="Open" value={open.length} />
          {answeredThisMonth ? <FooterCount label="Answered this month" value={answeredThisMonth} /> : null}
          <span>Found nothing in the last {WINDOW_DAYS} days</span>
        </>
      }
      renderPeek={(key, controls) => {
        const gap = items.find((candidate) => candidate.query === key);
        if (!gap) return null;
        const rank = open.indexOf(gap);
        return <GapPeek slug={workspaceSlug} gap={gap} rank={rank >= 0 ? rank + 1 : null} total={open.length} controls={controls} />;
      }}
    />
  );
}
