"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";
import { dateToDay, dayToDate } from "@/lib/roadmap-dates";
import type { TimelineBar, TimelineStatus } from "@/lib/roadmap-timeline";
import type { RequestItemData } from "@/types/request";
import { PortalFlagChips } from "../portal/flags";

/** Months on each idea's strip: last month, this one, and two ahead. */
const WINDOW_MONTHS = 4;

const SEGMENT: Record<TimelineStatus, string> = {
  progress: "#D9A93A",
  planned: "#B193DE",
  completed: "#6C9B7D",
};

const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const MONTH = new Intl.DateTimeFormat("en-US", { month: "short" });

/** How far through the window a day falls, 0 to 1, with every month the same width. */
function makePosition(today: string) {
  const now = dayToDate(today);
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const at = (day: string) => {
    const date = dayToDate(day);
    const months = (date.getFullYear() - start.getFullYear()) * 12 + (date.getMonth() - start.getMonth());
    const inMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return (months + (date.getDate() - 1) / inMonth) / WINDOW_MONTHS;
  };
  const months = Array.from({ length: WINDOW_MONTHS }, (_, i) => {
    const month = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return { key: dateToDay(month), label: MONTH.format(month), at: i / WINDOW_MONTHS, current: i === 1 };
  });
  return { at, months };
}

function dateLabel(bar: TimelineBar | null) {
  if (!bar) return "No date yet";
  if (bar.status === "completed") return `Shipped ${SHORT.format(dayToDate(bar.end))}`;
  if (bar.openEnd) return `Since ${SHORT.format(dayToDate(bar.start))}`;
  return `${SHORT.format(dayToDate(bar.start))} → ${SHORT.format(dayToDate(bar.end))}`;
}

const clamp = (n: number) => Math.min(Math.max(n, 0), 1);
const percent = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The roadmap on a phone (Paper "Mobile 1"): each idea on its own row with its whole name,
 * and a thin strip under it showing where it sits from last month to two months ahead.
 */
export function RoadmapMobileList({
  entries,
  today,
  sortLabel,
  hrefFor,
  onOpen,
  empty,
}: {
  entries: Array<{ item: RequestItemData; status: TimelineStatus; bar: TimelineBar | null }>;
  today: string;
  sortLabel: string;
  hrefFor: (slug: string) => string;
  onOpen: (event: React.MouseEvent, slug: string) => void;
  /** What shows when nothing is listed. */
  empty: React.ReactNode;
}) {
  const { at, months } = React.useMemo(() => makePosition(today), [today]);
  const now = at(today);

  return (
    <div className="-mx-3 flex flex-col sm:-mx-4">
      <div className="flex h-7 items-center gap-3 bg-[#F9F9F8] pr-3 pl-9 dark:bg-[#202020] sm:pr-4 sm:pl-10">
        <div aria-hidden className="relative h-full flex-1">
          {months.map(({ key, label, at: left, current }) => (
            <span
              key={key}
              className={cn(
                "absolute top-[7px] text-[11px] leading-[14px]",
                current ? cn("font-medium", notion.text) : notion.faint,
              )}
              style={{ left: percent(left) }}
            >
              {label}
            </span>
          ))}
          <span className="absolute top-5 size-1 -translate-x-1/2 rounded-full bg-[#E16F64]" style={{ left: percent(now) }} />
        </div>
        <span className={cn("w-[104px] shrink-0 text-right text-[11px] leading-[14px]", notion.faint)}>{sortLabel}</span>
      </div>

      <ol className="m-0 flex list-none flex-col p-0 pt-1">
        {entries.map(({ item, status, bar }) => {
          const from = bar ? clamp(at(bar.start)) : 0;
          const to = bar ? clamp(at(bar.end) + 1 / (30 * WINDOW_MONTHS)) : 0;
          const width = Math.max(to - from, 0.02);
          return (
            <li key={item.id}>
              <Link
                href={hrefFor(item.slug)}
                onClick={(event) => onOpen(event, item.slug)}
                className="flex flex-col gap-2 px-3 py-[11px] sm:px-4 transition-colors active:bg-[#F7F7F5] dark:active:bg-white/[0.04]"
              >
                <span className="flex items-start gap-2.5">
                  <StatusIcon status={status} className="mt-[3px] size-3.5 shrink-0" />
                  <span className={cn("min-w-0 flex-1 text-[15px] font-medium leading-5", notion.text)}>
                    {item.title}
                    {item.isPinned || item.isFeatured || item.isLocked ? (
                      <>
                        {" "}
                        <PortalFlagChips flags={item} tip={false} className="inline-flex align-[1px]" />
                      </>
                    ) : null}
                  </span>
                  <span className={cn("shrink-0 text-[13px] leading-5 tabular-nums", notion.label)}>
                    <span aria-hidden>▲ </span>
                    {item.upvotes}
                    <span className="sr-only"> votes</span>
                  </span>
                </span>
                <span className="flex items-center gap-3 pl-6">
                  {bar ? (
                    <span aria-hidden className="relative h-1.5 flex-1 rounded-full bg-[#F1F1EF] dark:bg-white/[0.06]">
                      {to > 0 && from < 1 ? (
                        <span
                          className="absolute inset-y-0 rounded-full"
                          style={{
                            left: percent(from),
                            width: percent(width),
                            background: bar.openEnd
                              ? `linear-gradient(90deg, ${SEGMENT[bar.status]} 70%, transparent)`
                              : SEGMENT[bar.status],
                          }}
                        />
                      ) : null}
                      <span
                        className="absolute -top-[3px] h-3 w-0.5 -translate-x-1/2 rounded-full bg-[#E16F64]"
                        style={{ left: percent(now) }}
                      />
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className="h-1.5 flex-1 rounded-full bg-[repeating-linear-gradient(90deg,#EDEDEB_0_4px,transparent_4px_8px)] dark:bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.08)_0_4px,transparent_4px_8px)]"
                    />
                  )}
                  <span className={cn("w-[104px] shrink-0 truncate text-right text-xs leading-4", notion.faint)}>
                    {dateLabel(bar)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {entries.length === 0 ? empty : null}
    </div>
  );
}
