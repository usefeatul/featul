"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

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

/** A row in a list (tags, boards, members, keys): no lines, a soft fill on hover. */
export const plainListRowClass = cn(
  "group/row -mx-2 flex min-h-[34px] min-w-0 items-center gap-2.5 rounded-md px-2 text-sm",
  "hover:bg-[#37352F]/[0.04] dark:hover:bg-white/[0.045]",
  notion.text,
);

/** The faint column headings over a list, when it needs them. */
export const plainListHeadClass = cn("flex h-7 items-center gap-2.5 text-xs font-medium", notion.faint);

/** A list row's trailing actions: shown on hover or focus, like the tag mock. */
export const plainRowActionsClass =
  "flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[aria-expanded=true]]:opacity-100 max-sm:opacity-100";

/** An empty list: one faint line. */
export function PlainEmpty({ children }: { children: React.ReactNode }) {
  return <p className={cn("py-2 text-sm", notion.faint)}>{children}</p>;
}

/*
 * Lists in the window are small tables, drawn like the public roadmap's table:
 * a soft grey well, a header row naming the columns, 36px rows that lift to
 * white on hover, and no lines between rows.
 */
const wellLine = "border-[#EDEDEB] dark:border-white/[0.07]";

/** One column of a table row or its header. Give trailing columns a fixed width so they line up. */
export const plainCellClass = "min-w-0 truncate";

export const plainTableRowClass = cn(
  "group/row flex h-9 min-w-0 items-center gap-3 px-3.5 text-[13px] leading-[18px]",
  "hover:bg-white dark:hover:bg-[#262626]",
  notion.text,
);

export function PlainTable({
  head,
  children,
  footer,
  label,
  className,
}: {
  /** The header row's cells, laid out like the rows' cells. */
  head: React.ReactNode;
  children: React.ReactNode;
  /** A last quiet row, such as "7 more". */
  footer?: React.ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className={cn("mt-1.5 overflow-hidden rounded-xl bg-[#F9F9F8] dark:bg-[#202020]", className)}
    >
      <div role="row" className={cn("flex h-9 items-center gap-3 border-b px-3.5 text-xs leading-4", wellLine, notion.label)}>
        {head}
      </div>
      <div role="rowgroup">{children}</div>
      {footer ? <div className={cn("flex h-9 items-center border-t px-3.5 text-[13px]", wellLine)}>{footer}</div> : null}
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
