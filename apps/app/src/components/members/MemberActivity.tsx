"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useMemberActivityQuery } from "@/components/team/useMemberActivityQuery";
import type { PaginatedActivity } from "@/types/activity";
import { ActivityEmpty } from "./ActivityEmpty";
import ActivityFeed from "./ActivityFeed";
import { ActivityHeatmap, useActivityDays } from "./ActivityHeatmap";

/** How much of the activity the peek shows before sending you to the page. */
const PEEK_ROWS = 10;

/** What a member has been doing: the year at a glance, then the log, a day at a time. */
export function MemberActivity({
  workspaceSlug,
  userId,
  initialActivity,
  fullHref,
}: {
  workspaceSlug: string;
  userId: string;
  initialActivity?: PaginatedActivity;
  /** The member's page. Given in the side peek, which shows the newest and links there for the rest. */
  fullHref?: string;
}) {
  const { items, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } = useMemberActivityQuery({
    slug: workspaceSlug,
    userId,
    initialActivity,
  });
  const dayTotals = useActivityDays(workspaceSlug, userId);
  const more = hasNextPage || items.length > PEEK_ROWS;

  // On the page, the next lot loads as the end comes into view.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = end.current;
    if (fullHref || !node || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [fullHref, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <section className="pt-5">
      <ActivityHeatmap workspaceSlug={workspaceSlug} userId={userId} />
      <ActivityFeed
        items={fullHref ? items.slice(0, PEEK_ROWS) : items}
        workspaceSlug={workspaceSlug}
        dayTotals={dayTotals}
        hasMore={fullHref ? more : hasNextPage}
        compact={Boolean(fullHref)}
      />
      {!isPending && items.length === 0 ? <ActivityEmpty category="all" className="py-10" /> : null}
      {!fullHref ? (
        <>
          <div ref={end} className="h-px" />
          {isFetchingNextPage ? <p className={cn("m-0 py-3 text-sm", notion.faint)}>Loading more…</p> : null}
        </>
      ) : more ? (
        <Link href={fullHref} className="mt-4 inline-block text-sm text-[#2383E2] dark:text-[#6FB2F5]">
          See all activity
        </Link>
      ) : null}
    </section>
  );
}
