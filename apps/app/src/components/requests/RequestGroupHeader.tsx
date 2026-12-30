"use client";

import { cn } from "@featul/ui/lib/utils";
import { statusLabel } from "@/lib/roadmap";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import { CrumbSeparatorIcon, Plus } from "@/components/global/icons";
import { STATUS_COLOR, notion, notionChip } from "./page/notion";
import { gridLine, tableInset } from "./table";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/** Opens one status group of the table: a toggle, the status as a Notion pill, and its count. */
export default function RequestGroupHeader({
  status,
  count,
  collapsed = false,
  onToggle,
  onAdd,
}: {
  status: RequestGroupStatus;
  count: number;
  collapsed?: boolean;
  onToggle?: () => void;
  onAdd?: () => void;
}) {
  const label = statusLabel(status);
  const color = notionChip[STATUS_COLOR[status]];
  return (
    <li className={cn("group/group flex h-11 list-none items-end pb-1.5", tableInset, notion.font)}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <ActionTooltip label={`${collapsed ? "Show" : "Hide"} ${label.toLowerCase()} requests`}>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Show" : "Hide"} ${label.toLowerCase()} requests`}
            className={cn("-ml-1 flex size-6 cursor-pointer items-center justify-center rounded-[5px]", notion.hover, notion.icon)}
          >
            <CrumbSeparatorIcon className={cn("size-3 transition-transform", !collapsed && "rotate-90")} />
          </button>
        </ActionTooltip>
        <h2 className="m-0 flex items-center gap-2 text-sm">
          <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 font-medium", color.chip)}>
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", color.dot)} />
            {label}
          </span>
          <span className={cn("tabular-nums", notion.faint)}>{count}</span>
        </h2>
        {onAdd ? (
          <ActionTooltip label={`Create a ${label.toLowerCase()} request`}>
            <button
              type="button"
              onClick={onAdd}
              aria-label={`Create a ${label.toLowerCase()} request`}
              className={cn(
                "flex size-6 cursor-pointer items-center justify-center rounded-[5px] opacity-0 transition-opacity group-hover/group:opacity-100 focus-visible:opacity-100",
                notion.hover,
                notion.icon,
              )}
            >
              <Plus className="size-3.5" />
            </button>
          </ActionTooltip>
        ) : null}
      </div>
    </li>
  );
}

/** The last line of a group: "+ New request", made in that status. */
export function NewRequestRow({ status, onAdd }: { status: RequestGroupStatus; onAdd: () => void }) {
  return (
    <li className={cn("flex h-[34px] list-none", tableInset, notion.font)}>
      <button
        type="button"
        onClick={onAdd}
        className={cn(
          "flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-b px-2 text-sm",
          gridLine,
          notion.faint,
          "hover:bg-[#37352F]/[0.03] dark:hover:bg-white/[0.03]",
        )}
      >
        <Plus aria-hidden className="size-3.5" />
        New request
        <span className="sr-only">in {statusLabel(status)}</span>
      </button>
    </li>
  );
}
