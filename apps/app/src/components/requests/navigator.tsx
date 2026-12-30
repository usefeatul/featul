"use client";

import { Illustration } from "@featul/ui/components/illustration";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X, SidebarPanelIcon, LoaderIcon } from "@/components/global/icons";

import { Button } from "@featul/ui/components/button";
import { Input, InputGroup } from "@featul/ui/components/input";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@featul/ui/components/tooltip";
import { PANEL_ARIA_SHORTCUTS } from "@/hooks/shortcut";
import { PanelShortcutKeys } from "@/components/global/keys";
import { cn } from "@featul/ui/lib/utils";
import { sidebarHeaderActionClassName } from "@/components/sidebar/styles";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { loadMoreRequests } from "@/lib/requests.actions";
import FiltersAction from "./actions/FiltersAction";

import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { QueueItem } from "./queueitem";
import { motion } from "framer-motion";
import { usePanelResize } from "@/hooks/usePanelResize";
import { Resizer } from "@/components/global/resizer";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import type { RequestItemData } from "@/types/request";

// Search, filter, and hide-panel icons in the queue header share one flat look.
const queueIconButtonClass =
  "size-8 rounded-lg border-0 bg-transparent p-0 text-accent shadow-none ring-0 before:hidden hover:bg-black/[0.06] hover:text-foreground focus-visible:text-foreground dark:bg-transparent dark:text-accent dark:hover:bg-white/[0.03] dark:hover:text-foreground [&_svg]:size-5";

export type RequestNavigatorPage = {
  items: RequestItemData[];
  nextOffset: number;
  totalCount: number;
  hasMore: boolean;
};

export default function Navigator({
  workspaceSlug,
  postId,
  open,
  onClose,
  initialWidth,
  initialPage,
}: {
  workspaceSlug: string;
  postId: string;
  open: boolean;
  initialWidth?: number;
  initialPage?: RequestNavigatorPage;
  onClose: () => void;
}) {
  const resize = usePanelResize(open, "requests", initialWidth, "left");
  const searchParams = useSearchParams();
  const [filterQuery, setFilterQuery] = useState(searchParams.toString());
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [searchOpen, setSearchOpen] = useState(Boolean(search));
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams(filterQuery);
  if (debouncedSearch) params.set("search", debouncedSearch);
  else params.delete("search");
  params.delete("page");
  const query = params.toString();
  const initialQuery = useRef(query).current;
  const filters = parseRequestFiltersFromSearchParams(params);
  const filterChips = [
    filters.status.length > 0
      ? { key: "status", label: `${filters.status.length} status` }
      : null,
    filters.board.length > 0
      ? { key: "board", label: `${filters.board.length} board` }
      : null,
    filters.tag.length > 0
      ? { key: "tag", label: `${filters.tag.length} tag` }
      : null,
    filters.author.length > 0
      ? { key: "author", label: `${filters.author.length} author` }
      : null,
    filters.order !== "newest" ? { key: "order", label: filters.order } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip));

  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState(postId);

  useEffect(() => setSelectedId(postId), [postId]);

  const { data, hasNextPage, isFetching, isError, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ["request-navigator", workspaceSlug, query],
      initialPageParam: 0,
      queryFn: ({ pageParam }) =>
        loadMoreRequests({
          slug: workspaceSlug,
          offset: pageParam,
          variant: "requests",
          query,
        }),
      getNextPageParam: (page, _pages, previousOffset) =>
        page.hasMore &&
        page.items.length > 0 &&
        page.nextOffset > previousOffset
          ? page.nextOffset
          : undefined,
      initialData:
        initialPage && query === initialQuery
          ? { pages: [initialPage], pageParams: [0] }
          : undefined,
      placeholderData: keepPreviousData,
      staleTime: 60_000,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
    });

  const listItems = [
    ...new Map(
      (data?.pages.flatMap((page) => page.items) ?? []).map((item) => [
        item.id,
        item,
      ]),
    ).values(),
  ];
  const totalCount = data?.pages[0]?.totalCount ?? listItems.length;
  const selectedIndex = listItems.findIndex((item) => item.id === selectedId);
  const positionLabel =
    selectedIndex >= 0
      ? `${selectedIndex + 1} of ${totalCount}`
      : `${totalCount}`;
  const clearFilter = (key: string) => {
    const next = new URLSearchParams(filterQuery);
    next.delete(key);
    next.delete("page");
    setFilterQuery(next.toString());
  };

  useLayoutEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop =
        queryClient.getQueryData<number>([
          "request-navigator-scroll",
          workspaceSlug,
          query,
        ]) ?? 0;
    }
  }, [queryClient, workspaceSlug, query]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!open || !sentinel || !hasNextPage || isFetching || isError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      },
      { root: scrollRef.current, rootMargin: "0px 0px 600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, hasNextPage, isFetching, isError, fetchNextPage]);

  return (
    <>
      <button
        type="button"
        aria-label="Close request queue"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={cn(
          "absolute inset-0 z-20 bg-black/35 backdrop-blur-[1px] transition-opacity duration-200 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <motion.aside
        ref={resize.panelRef}
        style={resize.style}
        id="request-navigator"
        aria-label="Request queue"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "absolute inset-x-0 bottom-0 z-30 h-[min(78dvh,44rem)] overflow-hidden rounded-t-lg bg-background shadow-2xl transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none",
          "md:relative md:inset-auto md:z-10 md:h-full md:shrink-0 md:rounded-none md:bg-transparent md:shadow-none md:transition-[width,opacity] md:duration-200",
          open
            ? "translate-y-0 opacity-100 md:w-[var(--resizable-panel-width)] md:translate-y-0"
            : "pointer-events-none translate-y-full opacity-0 md:w-0 md:translate-y-0",
          resize.isResizing && "md:transition-none",
        )}
      >
        <Resizer
          resize={resize}
          controls="request-navigator"
          label="Resize request sidebar"
          className="hidden md:flex"
        />
        <div className="flex h-full w-full flex-col overflow-hidden border-t border-border/70 bg-background md:w-[var(--resizable-panel-width)] md:rounded-none md:border-0 md:border-r md:border-border/60 md:shadow-none dark:border-sidebar-border">
          <div
            aria-hidden
            className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-lg bg-border md:hidden"
          />
          <div className="flex min-h-12 shrink-0 items-center justify-between px-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate text-sm font-semibold">Request queue</h2>
              {data ? (
                <span className="shrink-0 rounded-lg bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                  {positionLabel}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <ActionTooltip label={searchOpen ? "Hide request search" : "Search request queue"}>
                <Button
                  type="button"
                  variant="plain"
                  onClick={() => setSearchOpen((value) => !value)}
                  aria-label={
                    searchOpen ? "Hide request search" : "Search request queue"
                  }
                  aria-expanded={searchOpen}
                  className={cn(
                    queueIconButtonClass,
                    search && "text-primary dark:text-primary",
                  )}
                >
                  <Search className="size-5" />
                </Button>
              </ActionTooltip>
              <FiltersAction
                query={query}
                onQueryChange={setFilterQuery}
                showClear
                plain
                className={queueIconButtonClass}
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="plain"
                    onClick={onClose}
                    aria-label="Hide request list"
                    aria-keyshortcuts={PANEL_ARIA_SHORTCUTS}
                    aria-expanded={true}
                    aria-controls="request-navigator"
                    size="icon-sm"
                    className={sidebarHeaderActionClassName}
                  >
                    <SidebarPanelIcon className="size-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  sideOffset={6}
                  className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium"
                >
                  <span>Hide request list</span>
                  <PanelShortcutKeys />
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          {searchOpen ? (
            <div className="px-3 pb-2 pt-1">
              <InputGroup className="gap-2">
                <Search className="size-5 shrink-0" />
                <Input
                  variant="plain"
                  autoFocus
                  aria-label="Search request queue"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search requests…"
                />
                {search ? (
                  <ActionTooltip label="Clear search">
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear request search"
                      className="rounded-lg p-0.5 hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </ActionTooltip>
                ) : null}
              </InputGroup>
            </div>
          ) : null}

          {filterChips.length > 0 ? (
            <div className="scrollbar-hide flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-2">
              {filterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearFilter(chip.key)}
                  className="control-radius inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-black/5 px-2 text-[10px] font-medium capitalize text-muted-foreground transition-colors hover:bg-black/10 hover:text-foreground dark:bg-white/[0.05] dark:hover:bg-white/[0.08]"
                  aria-label={`Remove ${chip.label} filter`}
                >
                  {chip.label}
                  <X className="size-2.5" aria-hidden />
                </button>
              ))}
            </div>
          ) : null}

          <div
            ref={scrollRef}
            onScroll={(event) =>
              queryClient.setQueryData(
                ["request-navigator-scroll", workspaceSlug, query],
                event.currentTarget.scrollTop,
              )
            }
            data-workspace-scroll
            className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3"
            aria-busy={isFetching}
          >
            <ul className="m-0 min-w-0 list-none pb-2">
              {listItems.map((item) => (
                <QueueItem
                  key={item.id}
                  item={item}
                  workspaceSlug={workspaceSlug}
                  query={query}
                  active={item.id === selectedId}
                  onSelect={() => {
                    setSelectedId(item.id);
                    if (window.matchMedia("(max-width: 767px)").matches)
                      onClose();
                  }}
                />
              ))}
            </ul>
            {data &&
            !hasNextPage &&
            !listItems.length &&
            !isFetching &&
            !isError ? (
              <div className="flex flex-col items-center px-3 py-6 text-center text-sm text-accent">
                <Illustration name="search" className="mb-3" />
                No requests found.
              </div>
            ) : null}
            <div
              ref={sentinelRef}
              className="flex min-h-8 items-center justify-center"
            >
              {isError ? (
                <Button
                  variant="plain"
                  size="sm"
                  onClick={() => void (data ? fetchNextPage() : refetch())}
                >
                  Retry
                </Button>
              ) : null}
              {!isError && data && isFetching ? (
                <LoaderIcon
                  className="size-3.5 text-muted-foreground"
                  size={14}
                />
              ) : null}
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
