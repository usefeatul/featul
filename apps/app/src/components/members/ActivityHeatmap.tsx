"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";
import { buildHeatmap, countByDay, type HeatmapDay } from "@/lib/member/heatmap";
import { fetchMemberActivitySlots } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import { sectionTitle } from "./MemberProfile";

const SHADES = [
  "bg-[#EFEFED] dark:bg-[#222222]",
  "bg-[#D3E5EF] dark:bg-[#16324A]",
  "bg-[#A6CCE6] dark:bg-[#1F4E75]",
  "bg-[#66A9DA] dark:bg-[#2C74AC]",
  "bg-[#2383E2] dark:bg-[#5EAEF5]",
] as const;

const CELL = 14;
const STEP = CELL + 4;
/** Room for the weekday names and the gap after them. */
const LABELS = 26;
/** As many as the page column holds. */
const MAX_WEEKS = 41;

/** When a member acted, by calendar day; null until it has loaded in the browser. */
export function useActivityDays(slug: string, userId: string) {
  // Days are the reader's own, which only the browser knows.
  const inBrowser = useInBrowser();
  const { data } = useQuery({
    queryKey: teamQueryKeys.memberActivitySlots(slug, userId),
    queryFn: () => fetchMemberActivitySlots(slug, userId),
    staleTime: 60_000,
  });
  return useMemo(() => (inBrowser && data ? countByDay(data) : null), [inBrowser, data]);
}

/** As many weeks as fit the width. */
function useWeeks() {
  const ref = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const fit = Math.floor((node.clientWidth - LABELS + 4) / STEP);
      setWeeks(Math.min(MAX_WEEKS, Math.max(1, fit)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return { ref, weeks };
}

const actions = (count: number) => `${count} ${count === 1 ? "action" : "actions"}`;

export function ActivityHeatmap({ workspaceSlug, userId }: { workspaceSlug: string; userId: string }) {
  const days = useActivityDays(workspaceSlug, userId);
  const { ref, weeks } = useWeeks();
  const [hover, setHover] = useState<{ week: number; row: number; day: HeatmapDay } | null>(null);
  const heatmap = days && weeks ? buildHeatmap(days, weeks, new Date()) : null;
  const summary = heatmap
    ? `${heatmap.total ? actions(heatmap.total) : "No actions"} since ${heatmap.since}`
    : null;

  return (
    <div>
      <div className="flex min-h-7 items-center gap-2.5 pb-2">
        <h2 className={sectionTitle}>Activity</h2>
        {summary ? <span className={cn("truncate text-[13px]", notion.faint)}>{summary}</span> : null}
        <div aria-hidden className={cn("ml-auto flex shrink-0 items-center gap-1 text-xs", notion.faint)}>
          <span className="hidden pr-1 sm:inline">Less</span>
          {SHADES.map((shade) => (
            <span key={shade} className={cn("size-2.5 rounded-[2px]!", shade)} />
          ))}
          <span className="hidden pl-1 sm:inline">More</span>
        </div>
      </div>
      {/* The height is held while the squares load, so nothing below moves. */}
      <div ref={ref} className="mb-5 h-[146px]">
        {heatmap ? (
          <div role="img" aria-label={summary ?? undefined} className="relative w-max" onPointerLeave={() => setHover(null)}>
            <div className="flex gap-1">
              <div className={cn("flex w-[22px] shrink-0 flex-col gap-1 text-[11px] leading-[14px]", notion.faint)}>
                {["", "Mon", "", "Wed", "", "Fri", ""].map((label, index) => (
                  <span key={index} className="h-[14px]">{label}</span>
                ))}
              </div>
              {heatmap.weeks.map((week, index) => (
                <div key={week[0]!.key} className="flex flex-col gap-1">
                  {week.map((day, row) =>
                    day.isFuture ? (
                      <span key={day.key} className="size-[14px]" />
                    ) : (
                      <span
                        key={day.key}
                        onPointerEnter={() => setHover({ week: index, row, day })}
                        className={cn("size-[14px] rounded-[3px]", SHADES[day.level])}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
            <div className={cn("relative mt-2 h-4 text-xs", notion.faint)}>
              {heatmap.months.map((month) => (
                <span key={month.week} className="absolute top-0" style={{ left: LABELS + month.week * STEP }}>
                  {month.label}
                </span>
              ))}
            </div>
            {hover ? (
              <div
                className={cn(
                  "pointer-events-none absolute z-10 rounded-[8px] border border-[#E3E2E0] bg-white px-2.5 py-1 text-xs whitespace-nowrap shadow-[0_2px_8px_rgba(15,15,15,0.12)] dark:border-white/10 dark:bg-[#2C2C2C]",
                  notion.text,
                )}
                style={{
                  top: hover.row * STEP - 32,
                  // Held inside the grid at either end.
                  ...(hover.week > weeks / 2
                    ? { right: (weeks - 1 - hover.week) * STEP }
                    : { left: LABELS + hover.week * STEP }),
                }}
              >
                <span className="font-medium">{hover.day.count ? actions(hover.day.count) : "No actions"}</span>
                <span className={cn("pl-2", notion.label)}>{format(hover.day.date, "EEE, MMM d")}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
