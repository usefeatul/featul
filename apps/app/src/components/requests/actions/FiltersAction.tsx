"use client";

import { TagDot } from "@/components/global/tag";
import BoardDot from "@/components/global/BoardDot";
import React from "react";
import StatusIcon from "../StatusIcon";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverAnchor,
  PopoverList,
  PopoverListItem,
  PopoverSeparator,
} from "@featul/ui/components/popover";
import { Button } from "@featul/ui/components/button";
import {
  FilterIcon,
  ListFilterIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Clock,
  MessageCircleOff,
  ArrowUpDownIcon,
  BoardIcon as LayersIcon,
  TagIcon,
  MemberIcon,
  SearchIcon,
} from "@/components/global/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { getInitials } from "@/utils/user";

import { SORT_OPTIONS, type SortOrder } from "@/types/sort";

import { client } from "@featul/api/client";
import { STALE_STATUS_KEY } from "@featul/api/shared/stale";
import { LOW_INTERACTION_STATUS_KEY } from "@featul/api/shared/low-interaction";
import { SNOOZED_STATUS_KEY } from "@featul/api/shared/snooze";
import { getSlugFromPath } from "@/config/nav";
import { buildRequestsUrl } from "@/utils/request";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { cn } from "@featul/ui/lib/utils";
import { filterToolbarButtonClass } from "@/utils/filter/toolbar";
import {
  fetchWorkspaceStatusCounts,
  workspaceQueryKeys,
} from "@/lib/workspace/client";
import { setPopoverOpen, useFilterPopover } from "@/lib/filter/store";
import {
  RequestMultiSelectFilterList,
  useRequestMultiSelectFilter,
} from "./MultiSelectFilter";

type FilterView = "root" | "boards" | "status" | "tags" | "authors" | "sort";

const VIEW_TITLES: Record<Exclude<FilterView, "root">, string> = {
  status: "Status",
  authors: "Author",
  tags: "Tags",
  boards: "Boards",
  sort: "Sort",
};

/** Lower case without accents, so "tomas" finds "Tomás". */
function fold(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

const STATUS_OPTIONS = [
  { label: "Pending", value: "pending" },
  { label: "Review", value: "review" },
  { label: "Planned", value: "planned" },
  { label: "Progress", value: "progress" },
  { label: "Complete", value: "completed" },
  { label: "Closed", value: "closed" },
];

type BoardItem = {
  id: string;
  name: string;
  slug: string;
};

type TagItem = {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  count?: number;
};

function MenuTrailing() {
  return <ChevronRightIcon className="ml-auto size-3.5 shrink-0 text-accent" size={14} />;
}

export default function FiltersAction({
  className = "",
  query,
  onQueryChange,
  showClear = false,
  plain = false,
  label,
  field = false,
  popoverKey = "filters",
}: {
  /** Is the text field inside the filter bar, not a button: typing there narrows the menu. */
  field?: boolean;
  /** Set it apart when a second menu is on the same screen. */
  popoverKey?: string;
  /** Text beside the icon, for a toolbar with room to spell it out. */
  label?: string;
  className?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  showClear?: boolean;
  /** Flat icon trigger with no raised surface or active tint (request queue sidebar). */
  plain?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const routeParams = useSearchParams();
  const sp = React.useMemo(() => new URLSearchParams(query ?? routeParams.toString()), [query, routeParams]);
  const queryClient = useQueryClient();
  const slug = React.useMemo(() => getSlugFromPath(pathname), [pathname]);
  const [open, setOpen] = useFilterPopover(popoverKey);
  const [view, setView] = React.useState<FilterView>("root");
  const [term, setTerm] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();
  const { members } = useTeamMembers(slug, open);
  // A menu that leaves the screen while open must not come back already open.
  React.useEffect(() => () => setPopoverOpen(popoverKey, false), [popoverKey]);

  const filters = React.useMemo(
    () => parseRequestFiltersFromSearchParams(sp),
    [sp],
  );

  const { data: boards = [], isLoading: boardsLoading } = useQuery({
    queryKey: ["boards", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await client.board.byWorkspaceSlug.$get({ slug });
      const data = (await res.json().catch(() => null)) as {
        boards?: Array<{ id?: string; name?: string; slug?: string }>;
      } | null;
      return (Array.isArray(data?.boards) ? data.boards : [])
        .filter(
          (board): board is BoardItem =>
            typeof board?.id === "string" &&
            typeof board?.name === "string" &&
            typeof board?.slug === "string" &&
            board.slug !== "roadmap" &&
            board.slug !== "changelog",
        )
        .map((board) => ({
          id: board.id,
          name: board.name,
          slug: board.slug,
        }));
    },
    staleTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data: tags = [], isLoading: tagsLoading } = useQuery({
    queryKey: ["tags", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await client.board.tagsByWorkspaceSlug.$get({ slug });
      const data = (await res.json().catch(() => null)) as {
        tags?: Array<{
          id?: string;
          name?: string;
          slug?: string;
          color?: string | null;
          count?: number;
        }>;
      } | null;
      return (Array.isArray(data?.tags) ? data.tags : [])
        .filter(
          (
            tag,
          ): tag is Required<Pick<TagItem, "id" | "name" | "slug">> &
            Pick<TagItem, "color" | "count"> =>
            typeof tag?.id === "string" &&
            typeof tag?.name === "string" &&
            typeof tag?.slug === "string",
        )
        .map((tag) => ({
          id: tag.id,
          name: tag.name,
          slug: tag.slug,
          color: tag.color ?? null,
          count: typeof tag.count === "number" ? tag.count : undefined,
        }));
    },
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data: statusCounts } = useQuery({
    queryKey: workspaceQueryKeys.statusCounts(slug),
    queryFn: () => fetchWorkspaceStatusCounts(slug),
    enabled: Boolean(slug),
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const boardValues = React.useMemo(
    () => boards.map((item) => item.slug),
    [boards],
  );
  const tagValues = React.useMemo(() => tags.map((item) => item.slug), [tags]);
  const statusValues = React.useMemo(
    () => STATUS_OPTIONS.map((option) => option.value),
    [],
  );

  const memberValues = React.useMemo(() => members.map((member) => member.userId), [members]);
  const authorFilter = useRequestMultiSelectFilter({
    filterKey: "author",
    popoverKey: "filters-authors",
    values: memberValues,
    query,
    onQueryChange,
  });
  const boardFilter = useRequestMultiSelectFilter({
    filterKey: "board",
    popoverKey: "filters-boards",
    values: boardValues,
    query,
    onQueryChange,
  });
  const statusFilter = useRequestMultiSelectFilter({
    filterKey: "status",
    popoverKey: "filters-status",
    values: statusValues,
    query,
    onQueryChange,
  });
  const tagFilter = useRequestMultiSelectFilter({
    filterKey: "tag",
    popoverKey: "filters-tags",
    values: tagValues,
    query,
    onQueryChange,
  });

  const staleCount = Number(statusCounts?.[STALE_STATUS_KEY] ?? 0);
  const lowInteractionCount = Number(
    statusCounts?.[LOW_INTERACTION_STATUS_KEY] ?? 0,
  );
  const snoozedCount = Number(statusCounts?.[SNOOZED_STATUS_KEY] ?? 0);
  const isStaleActive =
    filters.status.length === 1 && filters.status[0] === STALE_STATUS_KEY;
  const isLowInteractionActive =
    filters.status.length === 1 &&
    filters.status[0] === LOW_INTERACTION_STATUS_KEY;
  const isSnoozedActive =
    filters.status.length === 1 && filters.status[0] === SNOOZED_STATUS_KEY;

  const statusSelectionCount = filters.status.filter(
    (value) =>
      value !== STALE_STATUS_KEY &&
      value !== LOW_INTERACTION_STATUS_KEY &&
      value !== SNOOZED_STATUS_KEY,
  ).length;

  const isActive =
    filters.order !== "newest" ||
    filters.board.length > 0 ||
    filters.tag.length > 0 ||
    filters.author.length > 0 ||
    statusSelectionCount > 0 ||
    isStaleActive ||
    isLowInteractionActive ||
    isSnoozedActive;

  const showStale = isStaleActive || staleCount > 0;
  const showLowInteraction = isLowInteractionActive || lowInteractionCount > 0;
  const showSnoozed = isSnoozedActive || snoozedCount > 0;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        setView("root");
        setTerm("");
      }
    },
    [setOpen],
  );

  React.useEffect(() => {
    if (!open || view !== "tags") return;
    queryClient.prefetchQuery({
      queryKey: ["tags", slug],
      queryFn: async () => {
        const res = await client.board.tagsByWorkspaceSlug.$get({ slug });
        const data = (await res.json().catch(() => null)) as {
          tags?: TagItem[];
        } | null;
        return Array.isArray(data?.tags) ? data.tags : [];
      },
      staleTime: 300_000,
      gcTime: 300_000,
    });
  }, [open, queryClient, slug, view]);

  const regularStatusSelected = React.useMemo(
    () =>
      statusFilter.selected.filter(
        (value) =>
          value !== STALE_STATUS_KEY &&
          value !== LOW_INTERACTION_STATUS_KEY &&
          value !== SNOOZED_STATUS_KEY,
      ),
    [statusFilter.selected],
  );

  const updateStatus = React.useCallback(
    (next: string[]) => {
      const href = buildRequestsUrl(slug, sp, { status: next, page: 1 });
      if (onQueryChange) onQueryChange(href.split("?")[1] || "");
      else React.startTransition(() => router.push(href, { scroll: false }));
    },
    [router, slug, sp, onQueryChange],
  );

  const toggleStatus = React.useCallback(
    (value: string) => {
      const next = regularStatusSelected.includes(value)
        ? regularStatusSelected.filter((item) => item !== value)
        : [...regularStatusSelected, value];
      updateStatus(next);
    },
    [regularStatusSelected, updateStatus],
  );

  const selectAllStatuses = React.useCallback(() => {
    const allSelected =
      statusValues.length > 0 &&
      statusValues.every((value) => regularStatusSelected.includes(value));
    updateStatus(allSelected ? [] : statusValues);
  }, [regularStatusSelected, statusValues, updateStatus]);

  const toggleSpecialStatus = React.useCallback(
    (
      key:
        | typeof STALE_STATUS_KEY
        | typeof LOW_INTERACTION_STATUS_KEY
        | typeof SNOOZED_STATUS_KEY,
      active: boolean,
    ) => {
      updateStatus(active ? [] : [key]);
    },
    [updateStatus],
  );

  const updateOrder = (order: SortOrder) => {
    const href = buildRequestsUrl(slug, sp, { order, page: 1 });
    if (onQueryChange) onQueryChange(href.split("?")[1] || "");
    else React.startTransition(() => router.push(href, { scroll: false }));
    handleOpenChange(false);
  };

  const goTo = (next: FilterView) => {
    setView(next);
    setTerm("");
    inputRef.current?.focus();
  };

  const runSearch = () => {
    const href = buildRequestsUrl(slug, sp, { search: term.trim(), page: 1 });
    if (onQueryChange) onQueryChange(href.split("?")[1] || "");
    else React.startTransition(() => router.push(href, { scroll: false }));
    handleOpenChange(false);
  };

  const needle = fold(term.trim());
  const matches = (text: string) => !needle || fold(text).includes(needle);

  const statusItems = STATUS_OPTIONS.map((option) => ({
    id: option.value,
    label: option.label,
    value: option.value,
    icon: <StatusIcon status={option.value} className="size-4" />,
  }));
  const authorItems = members.map((member) => {
    const name = member.name || member.email || "Member";
    return {
      id: member.userId,
      label: name,
      value: member.userId,
      icon: (
        <Avatar className="size-4 rounded-[5px] bg-muted bg-none shadow-none after:hidden dark:shadow-none">
          {member.image ? <AvatarImage src={member.image} alt="" className="rounded-[inherit]" /> : null}
          <AvatarFallback className="rounded-[inherit] text-[8px] font-semibold">{getInitials(name)}</AvatarFallback>
        </Avatar>
      ),
    };
  });
  const tagItems = tags.map((item) => ({ id: item.id, label: item.name, value: item.slug, icon: <TagDot /> }));
  const boardItems = boards.map((item) => ({
    id: item.id,
    label: item.name,
    value: item.slug,
    icon: <BoardDot boardSlug={item.slug} />,
  }));

  const categories = [
    { view: "status" as const, icon: <ListFilterIcon className="size-4 shrink-0" size={16} /> },
    { view: "authors" as const, icon: <MemberIcon className="size-4 shrink-0" /> },
    { view: "tags" as const, icon: <TagIcon className="size-4 shrink-0" size={16} /> },
    { view: "boards" as const, icon: <LayersIcon className="size-4 shrink-0" size={16} /> },
    { view: "sort" as const, icon: <ArrowUpDownIcon className="size-4 shrink-0" /> },
  ].filter((category) => matches(VIEW_TITLES[category.view]));

  /** Typing at the top level reaches into every list, so a value is one search away. */
  const found = needle
    ? [
        { field: "Status", items: statusItems, selected: regularStatusSelected, toggle: toggleStatus },
        { field: "Author", items: authorItems, selected: authorFilter.selected, toggle: authorFilter.toggle },
        { field: "Tag", items: tagItems, selected: tagFilter.selected, toggle: tagFilter.toggle },
        { field: "Board", items: boardItems, selected: boardFilter.selected, toggle: boardFilter.toggle },
      ].flatMap(({ items, ...group }) =>
        items.filter((item) => matches(item.label)).map((item) => ({ ...item, ...group })),
      )
    : [];

  const specials = [
    { key: STALE_STATUS_KEY as typeof STALE_STATUS_KEY, label: "Stale", Icon: CalendarIcon, active: isStaleActive, show: showStale },
    { key: LOW_INTERACTION_STATUS_KEY as typeof LOW_INTERACTION_STATUS_KEY, label: "Low Traction", Icon: MessageCircleOff, active: isLowInteractionActive, show: showLowInteraction },
    { key: SNOOZED_STATUS_KEY as typeof SNOOZED_STATUS_KEY, label: "Snoozed", Icon: Clock, active: isSnoozedActive, show: showSnoozed },
  ].filter((special) => special.show && matches(special.label));

  /** Arrows walk the rows from the search box; Enter there takes the first one. */
  const handleKeys = (event: React.KeyboardEvent) => {
    if (field && !open) {
      if (event.key === "ArrowDown") setOpen(true);
      return;
    }
    const rows = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[data-slot="popover-list-item"]') ?? []);
    if (event.key === "Enter") {
      if (event.target === inputRef.current && needle) {
        event.preventDefault();
        rows[0]?.click();
      }
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = rows.indexOf(event.target as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1);
    if (next < 0) inputRef.current?.focus();
    else rows[Math.min(next, rows.length - 1)]?.focus();
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {field ? (
        <PopoverAnchor asChild>
          <input
            ref={inputRef}
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            onKeyDown={handleKeys}
            role="combobox"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label="Filter or search posts"
            placeholder="Filter or search..."
            autoComplete="off"
            spellCheck={false}
            className="h-[30px] min-w-40 flex-1 bg-transparent px-0.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
        </PopoverAnchor>
      ) : (
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={plain ? "plain" : "card"}
            size={label ? "sm" : "icon-sm"}
            aria-label={isActive ? "Filter and sort requests, filters active" : "Filter and sort requests"}
            title="Filter and sort requests"
            aria-pressed={isActive}
            className={filterToolbarButtonClass(
              isActive && !plain,
              cn(
                !plain &&
                  "text-accent hover:text-foreground focus-visible:text-foreground dark:text-accent dark:hover:text-foreground dark:focus-visible:text-foreground",
                className,
              ),
            )}
          >
            <FilterIcon className="size-4" size={16} />
            {label ? <span className="hidden lg:inline">{label}</span> : null}
          </Button>
        </PopoverTrigger>
      )}
      <PopoverContent
        id={menuId}
        align={label || field ? "start" : "end"}
        sideOffset={field ? 10 : 4}
        // The caret stays in the bar's field while the menu is open beside it.
        onOpenAutoFocus={field ? (event) => event.preventDefault() : undefined}
        onCloseAutoFocus={field ? (event) => event.preventDefault() : undefined}
        onInteractOutside={(event) => {
          if (field && inputRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
        list className="w-max min-w-[152px] max-w-[260px] rounded-[12px]! [&>div]:w-full [&_[data-slot=popover-content-inner]]:w-full [&_[data-slot=popover-list]]:w-full [&_[data-slot=popover-list]]:p-1! [&_[data-slot=popover-list]]:gap-px [&_[data-slot=popover-list]]:max-h-[min(18rem,50vh)] [&_[data-slot=popover-separator]]:shrink-0 [&_[data-slot=popover-separator]]:my-0.5 [&_[data-slot=popover-list-item]]:h-[30px] [&_[data-slot=popover-list-item]]:shrink-0 [&_[data-slot=popover-list-item]]:gap-2 [&_[data-slot=popover-list-item]]:px-2 [&_[data-slot=popover-list-item]]:py-0 [&_[data-slot=popover-list-item]]:rounded-[8px]! [&_[data-slot=popover-list-item]_.text-sm]:text-[13px] [&_[data-slot=popover-list-item]_svg]:size-3.5 [&_[data-slot=popover-list-back]]:rounded-[8px]! [&_[data-slot=popover-list-highlight]]:rounded-[8px]!">
        <div
          ref={menuRef}
          className="w-full"
          onKeyDown={handleKeys}
          onMouseDown={field ? (event) => event.preventDefault() : undefined}
        >
          {field && view === "root" ? null : (
          <div className="flex h-8 items-center gap-2 border-b border-border/60 px-3">
            {view === "root" ? (
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <button
                type="button"
                onClick={() => goTo("root")}
                aria-label="Back to all filters"
                className="flex size-4 shrink-0 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <ChevronLeftIcon className="size-3.5" size={14} />
              </button>
            )}
            {field && view !== "root" ? (
              <span className="text-[13px] font-medium">{VIEW_TITLES[view]}</span>
            ) : (
              <input
                ref={inputRef}
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                aria-label={view === "root" ? "Filter or search posts" : `Filter ${VIEW_TITLES[view].toLowerCase()}`}
                placeholder={view === "root" ? "Filter..." : `${VIEW_TITLES[view]}...`}
                autoComplete="off"
                spellCheck={false}
                className="w-0 min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
              />
            )}
          </div>
          )}

          {view === "root" ? (
            <PopoverList>
              {categories.map((category) => (
                <PopoverListItem key={category.view} onClick={() => goTo(category.view)}>
                  {category.icon}
                  <span className="text-sm">{VIEW_TITLES[category.view]}</span>
                  <MenuTrailing />
                </PopoverListItem>
              ))}

              {categories.length > 0 && found.length > 0 ? <PopoverSeparator /> : null}
              {found.map((item) => (
                <PopoverListItem
                  key={`${item.field}-${item.id}`}
                  role="menuitemcheckbox"
                  aria-checked={item.selected.includes(item.value)}
                  onClick={() => {
                    item.toggle(item.value);
                    // Ready for the next thing to be typed.
                    if (field) setTerm("");
                  }}
                >
                  <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">{item.icon}</span>
                  <span className="min-w-0 truncate text-sm">{item.label}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    {item.selected.includes(item.value) ? "✓" : item.field}
                  </span>
                </PopoverListItem>
              ))}

              {specials.length > 0 && !needle ? <PopoverSeparator /> : null}
              {specials.map(({ key, label: name, Icon, active }) => (
                <PopoverListItem
                  key={key}
                  role="menuitemcheckbox"
                  aria-checked={active}
                  onClick={() => toggleSpecialStatus(key, active)}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="text-sm">{name}</span>
                  <span aria-hidden="true" className="ml-auto w-3 text-xs">{active ? "✓" : null}</span>
                </PopoverListItem>
              ))}

              {needle && categories.length + found.length + specials.length > 0 ? <PopoverSeparator /> : null}
              {needle ? (
                <PopoverListItem onClick={runSearch}>
                  <SearchIcon className="size-4 shrink-0" />
                  <span className="min-w-0 truncate text-sm">Search posts for “{term.trim()}”</span>
                </PopoverListItem>
              ) : null}
            </PopoverList>
          ) : null}

          {view === "sort" ? (
            <PopoverList>
              {SORT_OPTIONS.filter((option) => matches(option.label)).map(({ value, label }) => (
                <PopoverListItem
                  key={value}
                  role="menuitemradio"
                  aria-checked={filters.order === value}
                  onClick={() => updateOrder(value)}
                >
                  <span className="text-sm">{label}</span>
                  {filters.order === value ? <span className="ml-auto text-xs">✓</span> : null}
                </PopoverListItem>
              ))}
            </PopoverList>
          ) : null}
          {view === "status" ? (
            <RequestMultiSelectFilterList
              items={statusItems.filter((item) => matches(item.label))}
              selected={regularStatusSelected}
              isAllSelected={
                statusValues.length > 0 &&
                statusValues.every((value) => regularStatusSelected.includes(value))
              }
              onToggle={toggleStatus}
              onSelectAll={selectAllStatuses}
              hideSelectAll={Boolean(needle)}
              emptyLabel="No matches"
            />
          ) : null}
          {view === "authors" ? (
            <RequestMultiSelectFilterList
              items={authorItems.filter((item) => matches(item.label))}
              selected={authorFilter.selected}
              isAllSelected={authorFilter.isAllSelected}
              onToggle={authorFilter.toggle}
              onSelectAll={authorFilter.selectAll}
              hideSelectAll={Boolean(needle)}
              emptyLabel={needle ? "No matches" : "No teammates"}
            />
          ) : null}
          {view === "boards" ? (
            <RequestMultiSelectFilterList
              items={boardItems.filter((item) => matches(item.label))}
              selected={boardFilter.selected}
              isAllSelected={boardFilter.isAllSelected}
              onToggle={boardFilter.toggle}
              onSelectAll={boardFilter.selectAll}
              isLoading={boardsLoading}
              hideSelectAll={Boolean(needle)}
              emptyLabel={needle ? "No matches" : "No boards"}
            />
          ) : null}
          {view === "tags" ? (
            <RequestMultiSelectFilterList
              items={tagItems.filter((item) => matches(item.label))}
              selected={tagFilter.selected}
              isAllSelected={tagFilter.isAllSelected}
              onToggle={tagFilter.toggle}
              onSelectAll={tagFilter.selectAll}
              isLoading={tagsLoading}
              hideSelectAll={Boolean(needle)}
              emptyLabel={needle ? "No matches" : "No tags"}
            />
          ) : null}
          {showClear && isActive ? (
            <>
              <PopoverSeparator />
              <PopoverList className="w-full">
                <PopoverListItem onClick={() => {
                  const href = buildRequestsUrl(slug, sp, { status: [], board: [], tag: [], author: [], order: "newest", page: 1 });
                  if (onQueryChange) onQueryChange(href.split("?")[1] || "");
                  else React.startTransition(() => router.push(href, { scroll: false }));
                  setView("root");
                }}>
                  <span className="text-sm">Clear</span>
                </PopoverListItem>
              </PopoverList>
            </>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
