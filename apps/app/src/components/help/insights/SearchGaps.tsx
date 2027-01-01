"use client";

import React from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { HelpSearchGap, HelpSearchGapsPayload } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { AnalyticsIcon, CaretDownIcon, Copy, LockIcon, SearchIcon, WriteIcon } from "@/components/global/icons";
import { Tag, textActionClass } from "@/components/global/peek/blocks";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CalendarPropIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { Meter } from "../notion/bits";
import { Change, dayLabel, lineClass, number, points, starterClass } from "../notion/trends";
import { Property, Section } from "../notion/analytics";
import Pricing from "@/components/sidebar/pricing";
import { useWorkspacePlan } from "@/hooks/useWorkspacePlan";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, HiddenTable, InsightHead, InsightTable, primaryToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, daysSince, newArticleHref, failed, relativeDay, useInsight } from "./data";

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

const CHART_W = 440;
const CHART_H = 130;

/** Searches per day as the article analytics draw views: a line, and the day under the pointer. */
function GapChart({ series }: { series: GapDay[] }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const line = points(series.map((day) => day.search + day.ai), CHART_W, CHART_H, 2);
  const path = line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const hovered = hover === null ? undefined : series[hover];
  const dot = hover === null ? undefined : line[hover];
  const total = sum(series);
  return (
    <div>
      <div
        className="relative"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          if (series.length < 2) return;
          const box = event.currentTarget.getBoundingClientRect();
          const at = (event.clientX - box.left) / box.width;
          setHover(Math.max(0, Math.min(series.length - 1, Math.round(at * (series.length - 1)))));
        }}
      >
        <span className={cn("block h-5 text-xs tabular-nums", notion.label)}>
          {hovered
            ? `${times(hovered.search + hovered.ai)} on ${dayLabel(hovered.day)}${hovered.ai ? ` · ${hovered.ai} through Ask AI` : ""}`
            : ""}
        </span>
        <div className="relative">
          <svg
            role="img"
            aria-label={`${times(total)} over the last ${series.length} days`}
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className={cn("block h-[130px] w-full", lineClass)}
          >
            <polygon points={`${path} ${CHART_W - 2},${CHART_H} 2,${CHART_H}`} fill="currentColor" fillOpacity={0.1} />
            <polyline points={path} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {dot ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-px bg-[#37352F]/15 dark:bg-white/20"
                style={{ left: `${(dot[0] / CHART_W) * 100}%` }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2383E2] ring-2 ring-background dark:bg-[#5B97BD]"
                style={{ left: `${(dot[0] / CHART_W) * 100}%`, top: `${(dot[1] / CHART_H) * 100}%` }}
              />
            </>
          ) : null}
        </div>
      </div>
      <div className={cn("mt-2 flex justify-between text-xs tabular-nums", notion.faint)}>
        <span>{series[0] ? dayLabel(series[0].day) : ""}</span>
        <span>{series.length > 2 ? dayLabel(series[Math.floor((series.length - 1) / 2)]!.day) : ""}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

/** Each day's searches, newest first, as the article analytics list views. */
function GapDays({ series }: { series: GapDay[] }) {
  const rows = [...series].reverse();
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className={cn("border-b text-left text-[13px]", notion.divider, notion.label)}>
          <th className="h-8 font-medium">Day</th>
          <th className="h-8 w-20 text-right font-medium">Search</th>
          <th className="h-8 w-24 text-right font-medium">Ask AI</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((day, index) => (
          <tr key={day.day} className={cn("border-b last:border-0", notion.divider)}>
            <td className={cn("h-8", notion.text)}>{index === 0 ? "Today" : index === 1 ? "Yesterday" : dayLabel(day.day)}</td>
            <td className={cn("h-8 text-right tabular-nums", day.search ? notion.text : notion.placeholder)}>{day.search || "–"}</td>
            <td className={cn("h-8 text-right tabular-nums", day.ai ? notion.text : notion.placeholder)}>{day.ai || "–"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A gap in the side peek, laid out like the article analytics panel. */
function GapPeek({ slug, gap, controls }: { slug: string; gap: HelpSearchGap; controls: PeekControls }) {
  const [days, setDays] = React.useState<Period>(30);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const series = seriesOf(gap, days);
  const count = sum(series);
  // The server keeps 90 days, so only the shorter periods have a period before to compare with.
  const before = days * 2 <= WINDOW_DAYS ? sum(seriesOf(gap, days, days)) : 0;
  const search = series.reduce((total, day) => total + day.search, 0);
  const ai = series.reduce((total, day) => total + day.ai, 0);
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
        <Property label="Last searched">{relativeDay(gap.lastDay)}</Property>
        <Property label="Asked through">
          <span className="flex flex-wrap items-center gap-1.5">
            {search > 0 ? <Tag className={notionChip.gray.chip}>Search · {number(search)}</Tag> : null}
            {ai > 0 ? <Tag className={notionChip.purple.chip}>Ask AI · {number(ai)}</Tag> : null}
            {search + ai === 0 ? <span className={notion.placeholder}>–</span> : null}
          </span>
        </Property>
        <Property label="Articles found">
          <span className={notion.placeholder}>None</span>
        </Property>
      </dl>

      <div className={cn("border-t", notion.divider)} />

      <div className={notion.font}>
        <GapChart series={series} />
        <Section title="Every day" count={series.length}>
          <GapDays series={series} />
        </Section>
      </div>
    </InsightPeek>
  );
}

const SEARCH_COLUMN = { label: "Search", Icon: SearchIcon };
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
  const row = (gap: HelpSearchGap): InsightRow => ({
    key: gap.query,
    title: gap.query,
    icon: <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />,
    href: newArticleHref(workspaceSlug, gap.query),
    action: { label: "Write", Icon: WriteIcon, href: newArticleHref(workspaceSlug, gap.query) },
    cells: [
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
      columns={GAP_COLUMNS}
      sorts={[
        { id: "default", label: "Most searched" },
        { id: "recent", label: "Last searched" },
      ]}
      groups={[
        {
          key: "week",
          label: "This week",
          color: "yellow",
          position: "this week",
          rows: items.filter((gap) => daysSince(gap.lastDay) < 7).map(row),
        },
        {
          key: "earlier",
          label: "Earlier",
          color: "gray",
          position: "from earlier",
          rows: items.filter((gap) => daysSince(gap.lastDay) >= 7).map(row),
        },
      ]}
      footer={
        <>
          <FooterCount label="Count" value={items.length} />
          <span>Found nothing in the last {WINDOW_DAYS} days</span>
        </>
      }
      renderPeek={(key, controls) => {
        const gap = items.find((candidate) => candidate.query === key);
        return gap ? <GapPeek slug={workspaceSlug} gap={gap} controls={controls} /> : null;
      }}
    />
  );
}
