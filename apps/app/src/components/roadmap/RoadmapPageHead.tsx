"use client";

import React, { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@featul/auth/client";
import { cn } from "@featul/ui/lib/utils";
import { RoadmapIcon, XMarkIcon } from "@/components/global/icons";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { NewButton, ViewTab, toolButton } from "@/components/requests/RequestsPageHead";
import PageMenu from "@/components/global/PageMenu";
import { notion } from "@/components/requests/page/notion";
import { getSlugFromPath } from "@/config/nav";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import { buildRoadmapUrl, parseRoadmapFiltersFromSearchParams } from "@/utils/roadmap/url";
import RoadmapFiltersAction from "./actions/RoadmapFiltersAction";
import RoadmapSearchAction from "./actions/RoadmapSearchAction";
import RoadmapSortAction from "./actions/RoadmapSortAction";

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

/** The roadmap as a Notion database page: a title, then its view and tools. Desktop only. */
export default function RoadmapPageHead() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const { data: session, isPending } = useSession();
  // Which status a new request starts in; `null` keeps the dialog closed, "default" leaves it to the dialog.
  const [createStatus, setCreateStatus] = useState<RequestGroupStatus | "default" | null>(null);

  const { board, tag, order, search } = parseRoadmapFiltersFromSearchParams(searchParams);
  const isFiltering = board.length > 0 || tag.length > 0 || order !== "newest" || Boolean(search);

  const go = (overrides: Parameters<typeof buildRoadmapUrl>[2]) =>
    React.startTransition(() => router.push(buildRoadmapUrl(slug, searchParams, overrides), { scroll: false }));

  return (
    <div className={cn("hidden lg:block", notion.font)}>
      <div className="flex items-center gap-2.5 pt-12 pb-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-[#2383E2] text-white">
          <RoadmapIcon aria-hidden className="size-[18px]" />
        </span>
        <h1 className={cn("m-0 truncate text-[32px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>Roadmap</h1>
      </div>
      <div className="flex items-center justify-between gap-4 pb-2.5">
        <nav aria-label="Views" className="flex items-center gap-1">
          <ViewTab active icon={<TableViewIcon className="size-3.5" />} onClick={() => undefined}>
            Table
          </ViewTab>
        </nav>
        <div className="flex min-w-0 items-center gap-1">
          {search ? (
            <button
              type="button"
              onClick={() => go({ search: "" })}
              aria-label={`Remove search ${search}`}
              className={cn(toolButton, "flex min-w-0 cursor-pointer items-center")}
            >
              <span className="max-w-48 truncate">“{search}”</span>
              <XMarkIcon aria-hidden className="size-3 shrink-0" />
            </button>
          ) : null}
          {isFiltering ? (
            <button
              type="button"
              onClick={() => go({ board: [], tag: [], order: "newest", search: "" })}
              className={cn(toolButton, "flex cursor-pointer items-center")}
            >
              Clear
            </button>
          ) : null}
          <RoadmapFiltersAction label="Filter" popoverKey="roadmap-head-filters" className={toolButton} />
          <RoadmapSortAction label="Sort" className={toolButton} />
          {/* bg-none and the shadow reset drop the raised look the search button has elsewhere. */}
          <RoadmapSearchAction compact className={cn(toolButton, "w-7 justify-center bg-none px-0 dark:shadow-none")} />
          <PageMenu />
          <NewButton disabled={isPending || !session?.user} onCreate={setCreateStatus} />
        </div>
      </div>
      {createStatus ? (
        <CreatePostModal
          open
          onOpenChange={(open) => {
            if (!open) setCreateStatus(null);
          }}
          workspaceSlug={slug}
          user={session?.user}
          initialStatus={createStatus === "default" ? undefined : createStatus}
        />
      ) : null}
    </div>
  );
}
