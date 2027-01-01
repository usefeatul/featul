"use client";

import React from "react";
import { flatCardClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CaretDownIcon } from "@/components/global/icons";

/**
 * Set inside the settings window (Paper "Settings window · one design for every
 * section", A · Rows). Sections then drop their cards for plain groups: a small
 * heading, help text, and rows with the label on the left and the control on the
 * right. The full settings page keeps its cards.
 */
export const SettingsPlainContext = React.createContext(false);

export function useSettingsPlain() {
  return React.useContext(SettingsPlainContext);
}

/** The gap between groups in the window. */
export const plainGroupsClass = "flex flex-col gap-7";

/**
 * A table's last cell that is also the row's menu (Paper "Table 1 · Role is the
 * menu"): quiet text at the right edge that shows as a picker on row hover, with
 * the row's actions in its menu. Tables keep no empty column for a "⋯" button.
 */
export function PlainCellMenu({
  value,
  label,
  open,
  onOpenChange,
  children,
  className,
  start = false,
}: {
  /** What the cell says, such as the role. */
  value: React.ReactNode;
  /** The trigger's name for screen readers, such as "Maya's role". */
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The menu's PopoverList items. */
  children: React.ReactNode;
  className?: string;
  /** The row's only column: the menu sits on the left, on the name. */
  start?: boolean;
}) {
  return (
    <span role="cell" className={cn("flex min-w-0", start ? "flex-1 justify-start" : "shrink-0 justify-end", className)}>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              "flex h-6 min-w-0 cursor-pointer items-center gap-1 rounded-md px-1.5 outline-none",
              start ? "-ml-1.5 text-[13px]" : cn("-mr-1.5 text-xs", notion.label),
              "group-hover/row:bg-[#37352F]/[0.06] group-hover/row:text-[#37352F] aria-expanded:bg-[#37352F]/[0.06] aria-expanded:text-[#37352F]",
              "dark:group-hover/row:bg-white/[0.08] dark:group-hover/row:text-[#E6E6E6] dark:aria-expanded:bg-white/[0.08] dark:aria-expanded:text-[#E6E6E6]",
              "focus-visible:ring-2 focus-visible:ring-[#2383E2]/40",
            )}
          >
            <span className="truncate">{value}</span>
            <CaretDownIcon
              aria-hidden
              className="size-3 shrink-0 opacity-0 transition-opacity group-hover/row:opacity-60 group-focus-within/row:opacity-60 max-sm:opacity-60"
            />
          </button>
        </PopoverTrigger>
        <PopoverContent list align={start ? "start" : "end"} className="w-fit min-w-0">
          <PopoverList>{children}</PopoverList>
        </PopoverContent>
      </Popover>
    </span>
  );
}

/** A quiet last cell with no menu, lined up with the PlainCellMenu cells above and below it. */
export function PlainCellText({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span role="cell" className={cn("flex shrink-0 justify-end", className)}>
      <span className={cn("flex h-6 min-w-0 items-center gap-1 text-xs", notion.label)}>
        <span className="truncate">{children}</span>
        <span aria-hidden className="size-3 shrink-0" />
      </span>
    </span>
  );
}

/** A menu item that removes or deletes, in red. */
export function PlainDangerItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <PopoverListItem role="menuitem" onClick={onClick}>
      <span className="text-sm text-red-500">{children}</span>
    </PopoverListItem>
  );
}

/** An empty list: one faint line. */
export function PlainEmpty({ children }: { children: React.ReactNode }) {
  return <p className={cn("py-2 text-sm", notion.faint)}>{children}</p>;
}

/*
 * Lists in the window are small tables, drawn like the public roadmap's table:
 * the flat card every workspace card shares, a header row naming the columns,
 * 36px rows that lift on hover, and no lines between rows.
 */
const wellLine = "border-[#E6E6E3] dark:border-white/[0.07]";

/** One column of a table row or its header. Give trailing columns a fixed width so they line up. */
export const plainCellClass = "min-w-0 truncate";

export const plainTableRowClass = cn(
  "group/row flex h-9 min-w-0 items-center gap-3 px-3.5 text-[13px] leading-[18px]",
  "hover:bg-white dark:hover:bg-[#323232]",
  notion.text,
);

export function PlainTable({
  head,
  children,
  footer,
  label,
  className,
  footerClassName,
}: {
  /** The header row's cells, laid out like the rows' cells. */
  head: React.ReactNode;
  children: React.ReactNode;
  /** A last quiet row, such as "7 more". */
  footer?: React.ReactNode;
  label?: string;
  className?: string;
  footerClassName?: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className={cn("mt-1.5 overflow-hidden", flatCardClass, className)}
    >
      <div role="row" className={cn("flex h-9 items-center gap-3 border-b px-3.5 text-xs leading-4", wellLine, notion.label)}>
        {head}
      </div>
      <div role="rowgroup">{children}</div>
      {footer ? (
        <div className={cn("flex h-9 items-center border-t px-3.5 text-[13px]", wellLine, footerClassName)}>{footer}</div>
      ) : null}
    </div>
  );
}

/** The quiet "N more" / "Show less" button under a long table. */
export function PlainMore({ hidden, open, onToggle }: { hidden: number; open: boolean; onToggle: () => void }) {
  if (!open && hidden <= 0) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn("cursor-pointer text-left text-[13px]", notion.faint, "hover:text-[#37352F] dark:hover:text-[#E6E6E6]")}
    >
      {open ? "Show less" : `${hidden} more`}
    </button>
  );
}
