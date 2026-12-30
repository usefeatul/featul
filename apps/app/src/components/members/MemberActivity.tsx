"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CaretDownIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { CATEGORY_FILTERS } from "@/components/team/activity/utils";
import { useMemberActivityQuery } from "@/components/team/useMemberActivityQuery";
import type { PaginatedActivity } from "@/types/activity";
import { ActivityEmpty } from "./ActivityEmpty";
import { ActivityDots } from "./ActivityFeed";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { sectionTitle } from "./MemberProfile";

/** How much of the activity the peek shows before sending you to the page. */
const PEEK_ROWS = 10;

/** What a member has been doing: the year at a glance, then each thing, newest first. */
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
  const [open, setOpen] = useState(false);
  const { items, categoryFilter, setCategoryFilter, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useMemberActivityQuery({ slug: workspaceSlug, userId, initialActivity });
  const current = CATEGORY_FILTERS.find((filter) => filter.id === categoryFilter)?.label ?? "All";
  const more = hasNextPage || items.length > PEEK_ROWS;

  // On the page, the next lot loads as the end comes into view.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = end.current;
    if (!node || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <section className="pt-5">
      <ActivityHeatmap workspaceSlug={workspaceSlug} userId={userId} />
      <div className="flex h-7 items-center">
        <h2 className={sectionTitle}>Recent</h2>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Showing ${current}. Change`}
              className={cn("ml-auto flex h-6 cursor-pointer items-center gap-1.5 rounded-[5px] px-1.5 text-[13px]", notion.label, notion.hover)}
            >
              {current}
              <CaretDownIcon aria-hidden className="size-2.5" size={10} />
            </button>
          </PopoverTrigger>
          <PopoverContent list align="end" className="min-w-0 w-fit">
            <PopoverList>
              {CATEGORY_FILTERS.map((filter) => (
                <PopoverListItem
                  key={filter.id}
                  role="menuitemradio"
                  aria-checked={filter.id === categoryFilter}
                  onClick={() => {
                    setCategoryFilter(filter.id);
                    setOpen(false);
                  }}
                >
                  <span className="text-sm">{filter.label}</span>
                  {filter.id === categoryFilter ? <span className="ml-auto text-xs">✓</span> : null}
                </PopoverListItem>
              ))}
            </PopoverList>
          </PopoverContent>
        </Popover>
      </div>
      <ActivityDots items={fullHref ? items.slice(0, PEEK_ROWS) : items} workspaceSlug={workspaceSlug} />
      {!isPending && items.length === 0 ? <ActivityEmpty category={categoryFilter} className="py-10" /> : null}
      {!fullHref ? (
        <div ref={end} className="h-px" />
      ) : more ? (
        <Link href={fullHref} className="mt-4 inline-block text-sm text-[#2383E2] dark:text-[#6FB2F5]">
          See all activity
        </Link>
      ) : null}
    </section>
  );
}
