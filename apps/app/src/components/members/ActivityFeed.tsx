"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { buildDayGroups } from "@/components/team/activity/utils";
import { useInBrowser } from "@/hooks/useInBrowser";
import { activityHref, describeActivity, type FeedTone } from "@/lib/member/feed";
import { relativeTime } from "@/lib/time";
import type { ActivityItem } from "@/types/activity";

const DOT: Record<FeedTone, string> = {
  blue: "bg-[#529CCA]",
  purple: "bg-[#9A6DD7]",
  orange: "bg-[#D9730D]",
  green: "bg-[#6C9B7D]",
  yellow: "bg-[#C39116]",
  pink: "bg-[#D15796]",
  red: "bg-[#E16F64]",
  gray: "bg-[#91918E]",
};

/** A member's activity: a coloured dot, what happened, and how long ago. */
export function ActivityDots({ items, workspaceSlug }: { items: ActivityItem[]; workspaceSlug: string }) {
  // Days and "2h ago" depend on the reader's clock.
  const inBrowser = useInBrowser();
  if (!inBrowser) return null;
  const rows = buildDayGroups(items, workspaceSlug).flatMap((day) => day.rows);

  return (
    <ul className="m-0 list-none p-0">
      {rows.map((row) => {
        const entry = describeActivity(row.item);
        const href = activityHref(row.item, workspaceSlug);
        const repeated = row.kind === "group" ? row.items.length : 1;
        const subjectClass = cn("font-medium", notion.text);
        return (
          <li key={row.key} className="flex gap-2.5 py-1">
            <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-[50%]", DOT[entry.tone])} />
            <p className={cn("m-0 min-w-0 text-sm leading-5 wrap-break-word", notion.label)}>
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
              <time dateTime={new Date(row.item.createdAt).toISOString()} className={cn("pl-2 text-xs whitespace-nowrap", notion.faint)}>
                {relativeTime(new Date(row.item.createdAt).toISOString())}
              </time>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
