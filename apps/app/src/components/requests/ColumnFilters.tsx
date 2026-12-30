"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverSeparator,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { STALE_STATUS_KEY } from "@featul/api/shared/stale";
import { LOW_INTERACTION_STATUS_KEY } from "@featul/api/shared/low-interaction";
import { SNOOZED_STATUS_KEY } from "@featul/api/shared/snooze";
import { CalendarIcon, Clock, MessageCircleOff } from "@/components/global/icons";
import BoardDot from "@/components/global/BoardDot";
import { TagDot } from "@/components/global/tag";
import { getSlugFromPath, requestsBase } from "@/config/nav";
import { useBoardOptions, useTagOptions } from "@/hooks/useFilterOptions";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useFilterPopover } from "@/lib/filter/store";
import { statusLabel } from "@/lib/roadmap";
import { REQUEST_GROUP_ORDER } from "@/lib/request/statuses";
import { fetchWorkspaceStatusCounts, workspaceQueryKeys } from "@/lib/workspace/client";
import { buildRequestsUrl } from "@/utils/request";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { getInitials } from "@/utils/user";
import type { SortOrder } from "@/types/sort";
import { RequestMultiSelectFilterList, useRequestMultiSelectFilter } from "./actions/MultiSelectFilter";
import StatusIcon from "./StatusIcon";
import { notion } from "./page/notion";

const SPECIAL_STATUSES = [
  { key: STALE_STATUS_KEY, label: "Stale", Icon: CalendarIcon },
  { key: LOW_INTERACTION_STATUS_KEY, label: "Low Traction", Icon: MessageCircleOff },
  { key: SNOOZED_STATUS_KEY, label: "Snoozed", Icon: Clock },
] as const;

export type FilterColumn = "status" | "board" | "tags" | "author" | "votes" | "created";

/** What the table is filtered by, and whether the column names are showing their menus. */
export function useColumnFilterState() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const [mode, setMode] = useFilterPopover("column-filters");
  const filters = React.useMemo(() => parseRequestFiltersFromSearchParams(searchParams), [searchParams]);

  const picked =
    filters.status.length + filters.board.length + filters.tag.length + filters.author.length;
  // One status on its own is what the sidebar opens: that is navigation, not filtering.
  const navigationOnly = picked === 1 && filters.status.length === 1 && !filters.search;

  const clearAll = React.useCallback(() => {
    React.startTransition(() => router.replace(requestsBase(slug), { scroll: false }));
  }, [router, slug]);

  return {
    slug,
    filters,
    mode,
    toggleMode: () => setMode(!mode),
    isFiltering: !navigationOnly && (picked > 0 || Boolean(filters.search)),
    hasAnyFilter: picked > 0 || Boolean(filters.search),
    navigationOnly,
    clearAll,
  };
}

const CaretDown = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-3 shrink-0 opacity-70">
    <path fill="currentColor" d="M6.5 9h11a.6.6 0 0 1 .45 1l-5.5 6.1a.6.6 0 0 1-.9 0L6.05 10a.6.6 0 0 1 .45-1Z" />
  </svg>
);

type IconType = React.ComponentType<React.SVGProps<SVGSVGElement> & { className?: string }>;

type HeaderProps = { label: string; Icon: IconType; popoverKey: string };

/** A column name that opens a menu, saying what is picked once something is. */
export function HeaderMenu({
  label,
  Icon,
  popoverKey,
  picked,
  hideIcon = false,
  children,
}: HeaderProps & {
  /** For a column too narrow to hold the icon, the name and the caret. */
  hideIcon?: boolean;
  /** Short text for what the column is narrowed to, or nothing. */
  picked?: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useFilterPopover(popoverKey);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={picked ? `${label}: ${picked}. Change` : `Filter by ${label.toLowerCase()}`}
          className={cn(
            "-mx-1 flex h-6 min-w-0 cursor-pointer items-center gap-1.5 rounded-[5px] px-1",
            picked
              ? "bg-[#2383E2]/10 font-medium text-[#2383E2] dark:bg-[#2383E2]/20 dark:text-[#6FB2F5]"
              : cn(notion.hover, "hover:text-[#37352F] dark:hover:text-[#D4D4D4]"),
          )}
        >
          {hideIcon ? null : <Icon className={cn("size-3.5 shrink-0", !picked && notion.icon)} />}
          <span className="truncate">{picked ?? label}</span>
          <CaretDown />
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="min-w-0 w-fit">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

/** "Bugs" for one value, "3 boards" for more. */
function summarise(selected: string[], nameOf: (value: string) => string, plural: string) {
  if (selected.length === 0) return undefined;
  return selected.length === 1 ? nameOf(selected[0]!) : `${selected.length} ${plural}`;
}

function StatusHeader(props: HeaderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { slug, filters, mode, navigationOnly } = useColumnFilterState();
  const { data: counts } = useQuery({
    queryKey: workspaceQueryKeys.statusCounts(slug),
    queryFn: () => fetchWorkspaceStatusCounts(slug),
    enabled: Boolean(slug),
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const statuses = REQUEST_GROUP_ORDER as readonly string[];
  const selected = filters.status.filter((value) => statuses.includes(value));
  const special = SPECIAL_STATUSES.find((item) => filters.status.length === 1 && filters.status[0] === item.key);
  const specials = SPECIAL_STATUSES.filter((item) => item === special || Number(counts?.[item.key] ?? 0) > 0);

  const setStatus = (status: string[]) => {
    const href = buildRequestsUrl(slug, searchParams, { status, page: 1 });
    React.startTransition(() => router.push(href, { scroll: false }));
  };

  const picked =
    navigationOnly && !mode ? undefined : (special?.label ?? summarise(selected, statusLabel, "statuses"));

  return (
    <HeaderMenu {...props} picked={picked}>
      {() => (
        <>
          <RequestMultiSelectFilterList
            items={REQUEST_GROUP_ORDER.map((status) => ({
              id: status,
              value: status,
              label: statusLabel(status),
              icon: <StatusIcon status={status} className="size-4" />,
            }))}
            selected={selected}
            isAllSelected={selected.length === REQUEST_GROUP_ORDER.length}
            onToggle={(value) =>
              setStatus(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value])
            }
            onSelectAll={() => undefined}
            hideSelectAll
          />
          {specials.length > 0 ? (
            <>
              <PopoverSeparator />
              <PopoverList>
                {specials.map((item) => (
                  <PopoverListItem
                    key={item.key}
                    role="menuitemcheckbox"
                    aria-checked={item === special}
                    onClick={() => setStatus(item === special ? [] : [item.key])}
                  >
                    <item.Icon className="size-4 shrink-0" />
                    <span className="text-sm">{item.label}</span>
                    {item === special ? <span className="ml-auto text-xs">✓</span> : null}
                  </PopoverListItem>
                ))}
              </PopoverList>
            </>
          ) : null}
        </>
      )}
    </HeaderMenu>
  );
}

function BoardHeader(props: HeaderProps) {
  const { slug } = useColumnFilterState();
  const { boards, isLoading } = useBoardOptions(slug);
  const values = React.useMemo(() => boards.map((board) => board.slug), [boards]);
  const filter = useRequestMultiSelectFilter({ filterKey: "board", popoverKey: "filters-boards", values });
  const nameOf = (value: string) => boards.find((board) => board.slug === value)?.name ?? value;

  return (
    <HeaderMenu {...props} picked={summarise(filter.selected, nameOf, "boards")}>
      {() => (
        <RequestMultiSelectFilterList
          items={boards.map((board) => ({
            id: board.id,
            value: board.slug,
            label: board.name,
            icon: <BoardDot boardSlug={board.slug} />,
          }))}
          selected={filter.selected}
          isAllSelected={filter.isAllSelected}
          onToggle={filter.toggle}
          onSelectAll={filter.selectAll}
          isLoading={isLoading}
          emptyLabel="No boards"
          hideSelectAll
        />
      )}
    </HeaderMenu>
  );
}

function TagsHeader(props: HeaderProps) {
  const { slug } = useColumnFilterState();
  const { tags, isLoading } = useTagOptions(slug);
  const values = React.useMemo(() => tags.map((tag) => tag.slug), [tags]);
  const filter = useRequestMultiSelectFilter({ filterKey: "tag", popoverKey: "filters-tags", values });
  const nameOf = (value: string) => tags.find((tag) => tag.slug === value)?.name ?? value;

  return (
    <HeaderMenu {...props} picked={summarise(filter.selected, nameOf, "tags")}>
      {() => (
        <RequestMultiSelectFilterList
          items={tags.map((tag) => ({ id: tag.id, value: tag.slug, label: tag.name, icon: <TagDot /> }))}
          selected={filter.selected}
          isAllSelected={filter.isAllSelected}
          onToggle={filter.toggle}
          onSelectAll={filter.selectAll}
          isLoading={isLoading}
          emptyLabel="No tags"
          hideSelectAll
        />
      )}
    </HeaderMenu>
  );
}

function AuthorHeader(props: HeaderProps) {
  const { slug, filters } = useColumnFilterState();
  const [open] = useFilterPopover(props.popoverKey);
  // Names are only needed for the open menu, or to say who is picked.
  const { members } = useTeamMembers(slug, open || filters.author.length > 0);
  const values = React.useMemo(() => members.map((member) => member.userId), [members]);
  const filter = useRequestMultiSelectFilter({ filterKey: "author", popoverKey: "filters-authors", values });
  const nameOf = (value: string) => members.find((member) => member.userId === value)?.name || "Member";

  return (
    <HeaderMenu {...props} picked={summarise(filter.selected, nameOf, "authors")}>
      {() => (
        <RequestMultiSelectFilterList
          items={members.map((member) => {
            const name = member.name || member.email || "Member";
            return {
              id: member.userId,
              value: member.userId,
              label: name,
              icon: (
                <Avatar className="size-4 rounded-[5px] bg-muted bg-none shadow-none after:hidden dark:shadow-none">
                  {member.image ? <AvatarImage src={member.image} alt="" className="rounded-[inherit]" /> : null}
                  <AvatarFallback className="rounded-[inherit] text-[8px] font-semibold">
                    {getInitials(name)}
                  </AvatarFallback>
                </Avatar>
              ),
            };
          })}
          selected={filter.selected}
          isAllSelected={filter.isAllSelected}
          onToggle={filter.toggle}
          onSelectAll={filter.selectAll}
          emptyLabel="No teammates"
          hideSelectAll
        />
      )}
    </HeaderMenu>
  );
}

/** Votes and Created don't filter; their menus pick the order. */
function SortHeader({ options, ...props }: HeaderProps & { options: { value: SortOrder; label: string }[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { slug, filters } = useColumnFilterState();
  const sorted = filters.order !== "newest" && options.some((option) => option.value === filters.order);

  return (
    <HeaderMenu {...props} picked={sorted ? props.label : undefined} hideIcon={props.label === "Votes"}>
      {(close) => (
        <PopoverList>
          {options.map((option) => (
            <PopoverListItem
              key={option.value}
              role="menuitemradio"
              aria-checked={filters.order === option.value}
              onClick={() => {
                const href = buildRequestsUrl(slug, searchParams, { order: option.value, page: 1 });
                React.startTransition(() => router.push(href, { scroll: false }));
                close();
              }}
            >
              <span className="text-sm">{option.label}</span>
              {filters.order === option.value ? <span className="ml-auto text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      )}
    </HeaderMenu>
  );
}

/** Whether a column should show its menu: the Filter button is on, or the column is in use. */
export function useColumnMenu(column: FilterColumn) {
  const { mode, filters, navigationOnly } = useColumnFilterState();
  const inUse = {
    status: !navigationOnly && filters.status.length > 0,
    board: filters.board.length > 0,
    tags: filters.tag.length > 0,
    author: filters.author.length > 0,
    votes: filters.order === "likes",
    created: filters.order === "oldest",
  }[column];
  return mode || inUse;
}

export default function ColumnFilter({
  column,
  label,
  Icon,
  popoverKey = `column-${column}`,
}: {
  column: FilterColumn;
  label: string;
  Icon: IconType;
  /** Set apart a second menu for the same column, so the two don't open together. */
  popoverKey?: string;
}) {
  const props = { label, Icon, popoverKey };
  if (column === "status") return <StatusHeader {...props} />;
  if (column === "board") return <BoardHeader {...props} />;
  if (column === "tags") return <TagsHeader {...props} />;
  if (column === "author") return <AuthorHeader {...props} />;
  return (
    <SortHeader
      {...props}
      options={
        column === "votes"
          ? [
              { value: "likes", label: "Most Upvoted" },
              { value: "newest", label: "Newest" },
            ]
          : [
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
            ]
      }
    />
  );
}
