"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import {
  BoardIcon,
  ListChecks,
  ListFilterIcon,
  MemberIcon,
  SearchIcon,
  TagIcon,
  ArrowUpDownIcon,
  XMarkIcon,
} from "@/components/global/icons";
import { useActivePageFilters, type ActiveFilterKind } from "@/hooks/useActivePageFilters";
import { useFilterPopover } from "@/lib/filter/store";
import FiltersAction from "./actions/FiltersAction";
import { ActionTooltip } from "@/components/global/ActionTooltip";

const ICONS: Record<ActiveFilterKind, React.ComponentType<{ className?: string }>> = {
  search: SearchIcon,
  status: ListChecks,
  board: BoardIcon,
  tag: TagIcon,
  author: MemberIcon,
  sort: ArrowUpDownIcon,
};

/** Several values are counted rather than listed, so a chip stays short. */
const PLURALS: Partial<Record<ActiveFilterKind, string>> = {
  status: "statuses",
  board: "boards",
  tag: "tags",
  author: "authors",
};

/** Light purple, so what is being filtered on stands apart from the field around it. */
const segmentClass = "flex h-[30px] items-center gap-[7px] bg-[#e9e3fb] px-[11px] dark:bg-[#a78bfa]/[0.2]";

/** A search field holding the active filters, one chip for each kind, with the caret after them. */
export default function FilterBar({ className }: { className?: string }) {
  const { groups, isVisible, handleClearAll } = useActivePageFilters();
  const [menuOpen] = useFilterPopover("filters-bar");

  // Opening one status from the sidebar is navigation; the breadcrumb already says so.
  const onlyOneStatus =
    groups.length === 1 && groups[0]!.key === "status" && groups[0]!.values.length === 1;
  // Stays while its menu is open, so unticking the last filter does not pull it away.
  if ((!isVisible || onlyOneStatus) && !menuOpen) return null;

  return (
    <div
      className={cn(
        "min-h-[42px] flex-wrap items-center gap-2 rounded-[12px] border border-border bg-white p-[5px] text-[13px] font-medium transition-colors focus-within:border-foreground/25 dark:bg-white/[0.02]",
        className,
      )}
    >
      <SearchIcon aria-hidden className="ml-1.5 size-4 shrink-0 text-muted-foreground" />
      {groups.map((group) => {
        const Icon = ICONS[group.key] ?? ListFilterIcon;
        return (
          <div key={group.key} className="flex min-w-0 items-center gap-0.5 overflow-hidden rounded-[8px]">
            <span className={segmentClass}>
              <Icon className="size-4 shrink-0 text-foreground/60" />
              {group.field}
            </span>
            <span className={cn(segmentClass, "font-mono text-xs text-foreground/60")}>{group.operator}</span>
            <span className={cn(segmentClass, "min-w-0")} title={group.values.join(", ")}>
              <span className="max-w-64 truncate">
                {group.values.length > 1 ? `${group.values.length} ${PLURALS[group.key]}` : group.values[0]}
              </span>
            </span>
            <ActionTooltip label="Remove filter">
              <button
                type="button"
                onClick={group.onRemove}
                aria-label={`Remove ${group.field} filter`}
                className={cn(segmentClass, "cursor-pointer px-2.5 text-foreground/60 hover:bg-[#ddd4f8] hover:text-foreground dark:hover:bg-[#a78bfa]/[0.3]")}
              >
                <XMarkIcon className="size-3.5" />
              </button>
            </ActionTooltip>
          </div>
        );
      })}
      <FiltersAction popoverKey="filters-bar" field />
      {groups.length > 1 ? (
        <button
          type="button"
          onClick={handleClearAll}
          className="cursor-pointer rounded-[8px] px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}
