"use client";

import PageMenu from "@/components/global/PageMenu";
import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@featul/auth/client";
import { cn } from "@featul/ui/lib/utils";
import { Clock, FilterIcon, RequestsIcon } from "@/components/global/icons";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { getSlugFromPath } from "@/config/nav";
import { buildRequestsUrl } from "@/utils/request";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { fetchWorkspaceStatusCounts, workspaceQueryKeys } from "@/lib/workspace/client";
import { ROADMAP_STATUSES, statusLabel } from "@/lib/roadmap";
import { REQUEST_GROUP_ORDER, type RequestGroupStatus } from "@/lib/request/statuses";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { STALE_STATUS_KEY } from "@featul/api/shared/stale";
import SortAction from "./actions/SortAction";
import TeamFilter from "./TeamFilter";
import FilterBar from "./FilterBar";
import { useColumnFilterState } from "./ColumnFilters";
import StatusIcon from "./StatusIcon";
import { notion } from "./page/notion";
import { ActionTooltip } from "@/components/global/ActionTooltip";

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

export const toolButton = cn(
  "h-7 gap-1.5 rounded-[5px]! border-0 bg-transparent px-2 text-sm font-normal shadow-none ring-0 before:hidden dark:bg-transparent",
  notion.label,
  notion.hover,
  "hover:text-[#37352F] dark:hover:text-[#D4D4D4]",
);

/** A view tab, underlined when it is the one on screen. */
export function ViewTab({
  active,
  icon,
  children,
  ...props
}: { active: boolean; icon: React.ReactNode; children: React.ReactNode } & (
  | { href: string; onClick?: never; external?: boolean }
  | { href?: never; onClick: () => void; external?: never }
)) {
  // Option C: soft pills, no rule under them.
  const className = cn(
    "flex h-7 cursor-pointer items-center gap-1.5 rounded-[7px] px-2.5 text-sm transition-colors",
    active
      ? cn("bg-[#37352F]/[0.06] font-medium dark:bg-white/[0.08]", notion.text)
      : cn(notion.label, notion.hover, "hover:text-[#37352F] dark:hover:text-[#D4D4D4]"),
  );
  const inner = (
    <>
      {icon}
      {children}
    </>
  );
  return "href" in props && props.href ? (
    <Link
      href={props.href}
      className={className}
      aria-current={active ? "page" : undefined}
      {...(props.external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={props.onClick} className={className} aria-pressed={active}>
      {inner}
    </button>
  );
}

/** Notion's split "New" button: the left half creates a request, the caret picks its status first. */
export function NewButton({
  disabled,
  onCreate,
}: {
  disabled: boolean;
  onCreate: (status: RequestGroupStatus | "default") => void;
}) {
  const [open, setOpen] = useState(false);
  const half =
    "flex h-7 cursor-pointer items-center text-white transition-colors hover:bg-[#0077D4] disabled:cursor-default disabled:hover:bg-transparent";
  return (
    <div
      className={cn(
        "ml-1.5 flex items-stretch overflow-hidden rounded-[7px] bg-[#2383E2] shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]",
        disabled && "opacity-50",
      )}
    >
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => onCreate("default")}
        className={cn(half, "px-2.5 text-sm font-medium")}
      >
        New
      </button>
      <span aria-hidden className="w-px bg-white/35" />
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="New request in a status">
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              aria-label="New request in a status"
              className={cn(half, "px-1.5")}
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5">
                <path fill="currentColor" d="M6.5 9h11a.6.6 0 0 1 .45 1l-5.5 6.1a.6.6 0 0 1-.9 0L6.05 10a.6.6 0 0 1 .45-1Z" />
              </svg>
            </button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="end" className="min-w-0 w-fit">
          <PopoverList>
            {REQUEST_GROUP_ORDER.map((status) => (
              <PopoverListItem
                key={status}
                role="menuitem"
                aria-label={`New in ${statusLabel(status)}`}
                onClick={() => {
                  setOpen(false);
                  onCreate(status);
                }}
              >
                <StatusIcon status={status} className="size-4" />
                <span className="text-sm">{statusLabel(status)}</span>
              </PopoverListItem>
            ))}
          </PopoverList>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** The request list as a Notion database page: a title, then its views and tools. Desktop only. */
export default function RequestsPageHead() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const sp = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const { data: session, isPending } = useSession();
  // Which status a new request starts in; `null` keeps the dialog closed, "default" leaves it to the dialog.
  const [createStatus, setCreateStatus] = useState<RequestGroupStatus | "default" | null>(null);

  const { status: statuses, search } = React.useMemo(() => parseRequestFiltersFromSearchParams(sp), [sp]);
  const columnFilters = useColumnFilterState();
  const filterOn = columnFilters.mode || columnFilters.isFiltering;
  const isStale = statuses.length === 1 && statuses[0] === STALE_STATUS_KEY;
  const onlyStatus =
    statuses.length === 1 && (ROADMAP_STATUSES as readonly string[]).includes(statuses[0]!) ? statuses[0]! : null;

  const { data: statusCounts } = useQuery({
    queryKey: workspaceQueryKeys.statusCounts(slug),
    queryFn: () => fetchWorkspaceStatusCounts(slug),
    enabled: !!slug,
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  const staleCount = Number(statusCounts?.[STALE_STATUS_KEY] ?? 0);

  const setStale = (on: boolean) => {
    const href = buildRequestsUrl(slug, sp, { status: on ? [STALE_STATUS_KEY] : [], page: 1 });
    React.startTransition(() => router.push(href, { scroll: false }));
  };

  const title = isStale ? "Stale requests" : onlyStatus ? statusLabel(onlyStatus) : "All requests";

  return (
    <div className={cn("hidden lg:block", notion.font)}>
      <div className="flex items-center gap-2.5 pt-1 pb-4">
        {onlyStatus ? (
          <StatusIcon status={onlyStatus} className="size-7 shrink-0" />
        ) : (
          <span className="flex size-7 shrink-0 items-center justify-center [border-radius:6px] bg-[#2383E2] text-white">
            <RequestsIcon aria-hidden className="size-4" />
          </span>
        )}
        <h1 className={cn("m-0 truncate text-[28px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>{title}</h1>
      </div>
      <div className="flex items-center justify-between gap-4 pb-2.5">
        <nav aria-label="Views" className="flex items-center gap-1">
          <ViewTab
            active={!isStale}
            icon={<TableViewIcon className="size-3.5" />}
            onClick={() => (isStale ? setStale(false) : undefined)}
          >
            Table
          </ViewTab>
          {isStale || staleCount > 0 ? (
            <ViewTab active={isStale} icon={<Clock className="size-3.5" />} onClick={() => setStale(!isStale)}>
              Stale
              <span className={cn("tabular-nums", notion.faint)}>{staleCount}</span>
            </ViewTab>
          ) : null}
        </nav>
        <div className="flex items-center gap-1">
          <TeamFilter workspaceSlug={slug} className="peek-away mr-2 flex" />
          {columnFilters.isFiltering ? (
            <button type="button" onClick={columnFilters.clearAll} className={cn(toolButton, "flex cursor-pointer items-center")}>
              Clear
            </button>
          ) : null}
          {/* Turns the table's column names into filter menus. */}
          <ActionTooltip label="Filter">
            <button
              type="button"
              onClick={columnFilters.toggleMode}
              aria-pressed={columnFilters.mode}
              className={cn(
                toolButton,
                "flex cursor-pointer items-center",
                filterOn && cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text),
              )}
            >
              <FilterIcon aria-hidden className="size-4" size={16} />
              <span className="peek-label">Filter</span>
            </button>
          </ActionTooltip>
          <SortAction label="Sort" className={toolButton} />
          <PageMenu />
          <NewButton disabled={isPending || !session?.user} onCreate={setCreateStatus} />
        </div>
      </div>
      {/* The columns show what is picked; the bar is left for a text search, which has no column. */}
      {search ? <FilterBar className="mt-3 flex" /> : null}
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
