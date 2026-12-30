"use client";

import React from "react";
import type { ReactNode } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverList,
  PopoverListItem,
} from "@featul/ui/components/popover";
import { Button } from "@featul/ui/components/button";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFilterPopover } from "@/lib/filter/store";
import { getSlugFromPath } from "@/config/nav";
import {
  buildRequestsUrl,
  toggleValue,
  isAllSelected as isAllSel,
} from "@/utils/request";
import { filterToolbarButtonClass } from "@/utils/filter/toolbar";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";

type MultiSelectFilterKey = "status" | "board" | "tag" | "author";

type RequestFilterItem = {
  id: string;
  label: string;
  value: string;
  meta?: ReactNode;
  icon?: ReactNode;
};

type UseRequestMultiSelectFilterOptions = {
  filterKey: MultiSelectFilterKey;
  popoverKey: string;
  values: string[];
  query?: string;
  onQueryChange?: (query: string) => void;
};

type RequestMultiSelectFilterProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  ariaLabel: string;
  icon: ReactNode;
  items: RequestFilterItem[];
  selected: string[];
  isAllSelected: boolean;
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  isLoading?: boolean;
  emptyLabel?: string;
};

/** URL-backed multi-select for status/board/tag. Toggle writes search params. */
export function useRequestMultiSelectFilter({
  filterKey,
  popoverKey,
  values,
  query,
  onQueryChange,
}: UseRequestMultiSelectFilterOptions) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const routeParams = useSearchParams();
  const sp = React.useMemo(() => new URLSearchParams(query ?? routeParams.toString()), [query, routeParams]);
  const [open, setOpen] = useFilterPopover(popoverKey);
  const slug = React.useMemo(() => getSlugFromPath(pathname), [pathname]);

  const selected = React.useMemo(
    () => parseRequestFiltersFromSearchParams(sp)[filterKey],
    [filterKey, sp],
  );
  const isAllSelected = React.useMemo(
    () => isAllSel(values, selected),
    [selected, values],
  );

  const updateSelection = React.useCallback(
    (next: string[]) => {
      const href = buildRequestsUrl(slug, sp, {
        [filterKey]: next,
      } as Partial<{
        status: string[];
        board: string[];
        tag: string[];
        author: string[];
      }>);

      if (onQueryChange) {
        onQueryChange(href.split("?")[1] || "");
      } else {
        React.startTransition(() => router.push(href, { scroll: false }));
      }
    },
    [filterKey, router, slug, sp, onQueryChange],
  );

  const toggle = React.useCallback(
    (value: string) => {
      updateSelection(toggleValue(selected, value));
    },
    [selected, updateSelection],
  );

  const selectAll = React.useCallback(() => {
    updateSelection(isAllSelected ? [] : values);
  }, [isAllSelected, updateSelection, values]);

  return {
    open,
    setOpen,
    selected,
    isAllSelected,
    toggle,
    selectAll,
  };
}

type RequestMultiSelectFilterListProps = {
  items: RequestFilterItem[];
  selected: string[];
  isAllSelected: boolean;
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  isLoading?: boolean;
  emptyLabel?: string;
  /** For a narrowed list, where "all" would not mean the rows on screen. */
  hideSelectAll?: boolean;
};

export function RequestMultiSelectFilterList({
  items,
  selected,
  isAllSelected,
  onToggle,
  onSelectAll,
  isLoading = false,
  emptyLabel,
  hideSelectAll = false,
}: RequestMultiSelectFilterListProps) {
  if (isLoading) {
    return <div className="p-3 text-sm text-accent">Loading...</div>;
  }

  if (items.length === 0 && emptyLabel) {
    return <div className="p-3 text-sm text-accent">{emptyLabel}</div>;
  }

  return (
    <PopoverList>
      {items.map((item) => (
        <PopoverListItem
          key={item.id}
          role="menuitemcheckbox"
          aria-checked={selected.includes(item.value)}
          onClick={() => onToggle(item.value)}
        >
          {item.icon ? <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">{item.icon}</span> : null}
          <span className="truncate text-sm">{item.label}</span>
          {item.meta}
          {selected.includes(item.value) ? (
            <span className={item.meta ? "ml-1 text-xs" : "ml-auto text-xs"}>
              ✓
            </span>
          ) : null}
        </PopoverListItem>
      ))}
      {hideSelectAll ? null : (
        <PopoverListItem
          onClick={onSelectAll}
          role="menuitemcheckbox"
          aria-checked={isAllSelected}
        >
          <span className="text-sm">Select all</span>
          {isAllSelected ? <span className="ml-auto text-xs">✓</span> : null}
        </PopoverListItem>
      )}
    </PopoverList>
  );
}

export function RequestMultiSelectFilter({
  open,
  onOpenChange,
  className = "",
  ariaLabel,
  icon,
  items,
  selected,
  isAllSelected,
  onToggle,
  onSelectAll,
  isLoading = false,
  emptyLabel,
}: RequestMultiSelectFilterProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <ActionTooltip label={ariaLabel}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="card"
            size="icon-sm"
            aria-label={ariaLabel}
            aria-pressed={selected.length > 0}
            className={filterToolbarButtonClass(selected.length > 0, className)}
          >
            {icon}
          </Button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list className="min-w-0 w-fit">
        <RequestMultiSelectFilterList
          items={items}
          selected={selected}
          isAllSelected={isAllSelected}
          onToggle={onToggle}
          onSelectAll={onSelectAll}
          isLoading={isLoading}
          emptyLabel={emptyLabel}
        />
      </PopoverContent>
    </Popover>
  );
}
