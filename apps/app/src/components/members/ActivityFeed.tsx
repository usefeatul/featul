"use client";

import React from "react";
import Link from "next/link";
import { format, isThisYear, isToday, isYesterday } from "date-fns";
import { cn } from "@featul/ui/lib/utils";
import { ChangelogIcon, CollectIcon, EditIcon, TagIcon, Trash2 } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { buildDayGroups } from "@/components/team/activity/utils";
import { useInBrowser } from "@/hooks/useInBrowser";
import { activityHref, describeActivity, type FeedIcon, type FeedTone } from "@/lib/member/feed";
import type { ActivityItem } from "@/types/activity";

/** Colour sits on the icon alone, one for each kind of activity. */
export const TONE: Record<FeedTone, string> = {
  blue: "text-[#2383E2] dark:text-[#5EAEF5]",
  purple: "text-[#7C4FB3] dark:text-[#BB8FE8]",
  orange: "text-[#D9730D] dark:text-[#F5A25D]",
  green: "text-[#2F7D4F] dark:text-[#5FD092]",
  yellow: "text-[#B78A14] dark:text-[#EBC34D]",
  pink: "text-[#A83A6E] dark:text-[#F283B0]",
  red: "text-[#C4554D] dark:text-[#E16F64]",
  gray: "text-[#91918E] dark:text-[#7F7F7F]",
};

const rule = "border-[#EDECE9] dark:border-white/[0.07]";

const Shape = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className="size-3">
    <path fill="currentColor" d={path} />
  </svg>
);

export function EventIcon({ icon }: { icon: FeedIcon }) {
  const size = "size-3";
  if (icon === "comment") return <CollectIcon aria-hidden className={size} size={12} />;
  if (icon === "tag") return <TagIcon aria-hidden className={size} size={12} />;
  if (icon === "changelog") return <ChangelogIcon aria-hidden className={size} />;
  if (icon === "trash") return <Trash2 aria-hidden className={size} size={12} />;
  if (icon === "edit") return <EditIcon aria-hidden className={size} size={12} />;
  if (icon === "plus") return <Shape path="M6.7 2h2.6v4.7H14v2.6H9.3V14H6.7V9.3H2V6.7h4.7z" />;
  if (icon === "upvote") return <Shape path="M8 2.5 15 13H1z" />;
  return <Shape path="M9 2.5 14.5 8 9 13.5V10H2V6h7z" />;
}

/** One line of a log: a coloured icon, what happened, and the time on the right; `below` sits under the words. */
export function LogRow({
  tone,
  icon,
  time,
  children,
  below,
}: {
  tone: FeedTone;
  icon: FeedIcon;
  time: Date;
  children: React.ReactNode;
  below?: React.ReactNode;
}) {
  return (
    <li className="list-none py-[7px]">
      <div className="flex items-start gap-3">
        <span className={cn("flex h-5 w-3 shrink-0 items-center justify-center", TONE[tone])}>
          <EventIcon icon={icon} />
        </span>
        <div className={cn("m-0 min-w-0 flex-1 text-sm leading-5 wrap-break-word", notion.label)}>{children}</div>
        <time
          dateTime={time.toISOString()}
          title={time.toLocaleString()}
          className={cn("shrink-0 text-[13px] leading-5 tabular-nums", notion.faint)}
        >
          {format(time, "HH:mm")}
        </time>
      </div>
      {below ? <div className="mt-1.5 ml-6">{below}</div> : null}
    </li>
  );
}

/** A quoted line under a log row, such as a comment's words. */
export function LogQuote({ children }: { children: React.ReactNode }) {
  return (
    <p className={cn("m-0 line-clamp-3 border-l-2 border-[#E3E2E0] pl-3 text-sm leading-5 wrap-break-word dark:border-white/[0.12]", notion.label)}>
      {children}
    </p>
  );
}

/** One day of a log, with the day and how much happened in the margin. */
export function LogDay({
  date,
  count,
  compact = false,
  children,
}: {
  date: Date;
  /** Left out when the day may be cut short. */
  count?: number;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col border-b py-3.5 sm:flex-row", rule)}>
      <div className={cn("flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-start sm:gap-0 sm:pt-[7px]", compact ? "sm:w-24" : "sm:w-30")}>
        <h3 className={cn("m-0 text-[13px] leading-5 font-medium", notion.text)}>{dayLabel(date)}</h3>
        {count ? (
          <span className={cn("text-xs leading-[18px] tabular-nums", notion.faint)}>
            {count} {count === 1 ? "action" : "actions"}
          </span>
        ) : null}
      </div>
      <ol className="m-0 min-w-0 flex-1 list-none p-0">{children}</ol>
    </section>
  );
}

function FeedRow({ item, workspaceSlug, repeated }: { item: ActivityItem; workspaceSlug: string; repeated: number }) {
  const entry = describeActivity(item);
  const href = activityHref(item, workspaceSlug);
  const subjectClass = cn("font-medium", notion.text);
  return (
    <LogRow
      tone={entry.tone}
      icon={entry.icon}
      time={new Date(item.createdAt)}
      below={entry.quote ? <LogQuote>{entry.quote}</LogQuote> : null}
    >
      {entry.verb.charAt(0).toUpperCase() + entry.verb.slice(1)}
      {entry.subject ? (
        <>
          {" "}
          {href ? (
            <Link href={href} className={cn(subjectClass, "hover:underline")}>{entry.subject}</Link>
          ) : (
            <span className={subjectClass}>{entry.subject}</span>
          )}
        </>
      ) : null}
      {entry.after ? ` ${entry.after}` : null}
      {repeated > 1 ? <span className={notion.faint}> ×{repeated}</span> : null}
    </LogRow>
  );
}

export function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, isThisYear(date) ? "EEE, MMM d" : "MMM d, yyyy");
}

/** A member's activity as a log, one line each, with the day in the margin. */
export default function ActivityFeed({
  items,
  workspaceSlug,
  dayTotals,
  hasMore = false,
  compact = false,
}: {
  items: ActivityItem[];
  workspaceSlug: string;
  /** Everything done each day, when the log is not filtered. */
  dayTotals?: Map<string, number> | null;
  /** Older rows are still to come, so the last day may be cut short. */
  hasMore?: boolean;
  compact?: boolean;
}) {
  // Days and clock times are the reader's own.
  const inBrowser = useInBrowser();
  if (!inBrowser) return null;
  const days = buildDayGroups(items, workspaceSlug);

  return (
    <div>
      {days.map((day, index) => {
        const loaded = day.rows.reduce((sum, row) => sum + (row.kind === "group" ? row.items.length : 1), 0);
        // Without the day's total, a cut-short last day has no count to give.
        const count = dayTotals?.get(day.key) ?? (hasMore && index === days.length - 1 ? 0 : loaded);
        return (
          <LogDay key={day.key} date={new Date(day.rows[0]!.item.createdAt)} count={count} compact={compact}>
            {day.rows.map((row) => (
              <FeedRow
                key={row.key}
                item={row.item}
                workspaceSlug={workspaceSlug}
                repeated={row.kind === "group" ? row.items.length : 1}
              />
            ))}
          </LogDay>
        );
      })}
    </div>
  );
}
