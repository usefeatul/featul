"use client";

import React from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { HelpSearchGap } from "@featul/api/help/insights";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { AnalyticsIcon, Copy, InfoIcon, SearchGapIcon, SearchIcon, WriteIcon } from "@/components/global/icons";
import {
  Callout,
  InlineTable,
  PeekDivider,
  PropList,
  PropRow,
  Tag,
  WeekBars,
  textActionClass,
} from "@/components/global/peek/blocks";
import { CalendarPropIcon, DocPropIcon, LinkPropIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { Meter } from "../notion/bits";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, InsightHead, InsightTable, primaryToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, daysSince, newArticleHref, failed, relativeDay, shortDay, useInsight } from "./data";

/** How far back searches are counted. */
const WINDOW_DAYS = 90;
const WEEKS = 13;

const times = (count: number) => `${count} ${count === 1 ? "search" : "searches"}`;

/** The gap's searches counted into weeks, oldest first, the last ending today. */
function weeksOf(gap: HelpSearchGap) {
  const totals = Array.from({ length: WEEKS }, () => 0);
  for (const { day, search, ai } of gap.days) {
    const ago = Math.floor(daysSince(day) / 7);
    if (ago >= 0 && ago < WEEKS) totals[WEEKS - 1 - ago]! += search + ai;
  }
  return totals.map((value, index) => ({
    value,
    start: new Date(Date.now() - ((WEEKS - index) * 7 - 1) * 86_400_000).toISOString().slice(0, 10),
  }));
}

function GapPeek({ slug, gap, controls }: { slug: string; gap: HelpSearchGap; controls: PeekControls }) {
  const search = gap.days.reduce((sum, day) => sum + day.search, 0);
  const ai = gap.days.reduce((sum, day) => sum + day.ai, 0);
  const weeks = weeksOf(gap);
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
      menu={[
        { label: "Copy search", icon: <Copy className="size-4" />, copy: gap.query },
        { label: "View analytics", icon: <AnalyticsIcon className="size-4" />, href: `/workspaces/${slug}/help/analytics` },
      ]}
    >
      <PropList label="Search properties">
        <PropRow icon={<AnalyticsIcon />} label="Searches">
          <span className="tabular-nums">
            {gap.count} in {WINDOW_DAYS} days
          </span>
        </PropRow>
        <PropRow icon={<CalendarPropIcon />} label="Last searched">
          {relativeDay(gap.lastDay)}
        </PropRow>
        <PropRow icon={<LinkPropIcon />} label="Asked through">
          {search > 0 ? <Tag className={notionChip.gray.chip}>Search · {search}</Tag> : null}
          {ai > 0 ? <Tag className={notionChip.purple.chip}>Ask AI · {ai}</Tag> : null}
        </PropRow>
        <PropRow icon={<DocPropIcon />} label="Articles found">
          <span className={notion.placeholder}>None</span>
        </PropRow>
      </PropList>
      <PeekDivider />
      <Callout tone="blue" icon={<InfoIcon />}>
        Visitors looked for this and found nothing. Write an article that answers it.
      </Callout>

      <section className="flex flex-col gap-3">
        <h3 className={cn("m-0 text-base font-semibold", notion.text)}>Searches by week</h3>
        <WeekBars
          bars={weeks.map((week, index) => ({
            label: shortDay(week.start),
            title: `Week of ${shortDay(week.start)}: ${times(week.value)}`,
            parts: [{ value: week.value, className: index === weeks.length - 1 ? "bg-[#529CCA]" : "bg-[#A6CCE6] dark:bg-[#2F5570]" }],
          }))}
        />
      </section>

      <section className="flex flex-col gap-1.5">
        <h3 className={cn("m-0 text-base font-semibold", notion.text)}>Recent days</h3>
        <InlineTable
          columns={[{ label: "Day" }, { label: "Search", width: 100 }, { label: "Ask AI", width: 100 }]}
          rows={gap.days.slice(0, 7).map((day) => ({
            key: day.day,
            cells: [
              <span key="day">{relativeDay(day.day)}</span>,
              <span key="search" className={cn("tabular-nums", !day.search && notion.placeholder)}>{day.search || "–"}</span>,
              <span key="ai" className={cn("tabular-nums", !day.ai && notion.placeholder)}>{day.ai || "–"}</span>,
            ],
          }))}
        />
      </section>
    </InsightPeek>
  );
}

export default function SearchGaps({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ allowed: boolean; items: HelpSearchGap[] }>(workspaceSlug, "gaps", () =>
    client.help.searchGaps.$get({ slug: workspaceSlug }),
  );
  const items = query.data?.items ?? [];
  const action = (
    <Link href={`/workspaces/${workspaceSlug}/help/new`} className={primaryToolClass}>
      New article
    </Link>
  );

  if (!query.data || !query.data.allowed || items.length === 0) {
    return (
      <>
        <InsightHead title="Search gaps" Icon={SearchGapIcon} action={action} />
        {!query.data ? (
          failed(query, "searchGaps")
        ) : !query.data.allowed ? (
          <Empty
            illustration="searchGaps"
            title="See what visitors can’t find"
            description="Search gaps are included in the Professional plan."
          >
            <Button asChild className="px-4">
              <Link href={`/workspaces/${workspaceSlug}/settings/billing`}>View plans</Link>
            </Button>
          </Empty>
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
      Icon={SearchGapIcon}
      action={action}
      column={{ label: "Search", Icon: SearchIcon }}
      columns={[
        { label: "Searches", Icon: AnalyticsIcon, className: "flex w-[120px] shrink-0 sm:w-[170px]" },
        { label: "Last searched", Icon: CalendarPropIcon, className: "peek-fold hidden w-[140px] shrink-0 sm:flex" },
      ]}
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
