"use client";

import React, { useId, useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { STATUS_COLOR, notion, notionChip } from "@/components/requests/page/notion";
import { normalizeRoadmapStatus, statusLabel } from "@/lib/roadmap";

/* The pieces every side peek is written with: a page icon, a title, properties, then blocks. */

/** The column a page is written in, in the peek and on the full page alike: centred, one measure. */
export const peekColumn = "mx-auto w-full max-w-[752px] px-6 sm:px-14";

export const peekTitleClass = "m-0 min-w-0 text-[34px] font-bold leading-[42px] tracking-[-0.02em] wrap-break-word";

/** The line between a page's properties and its text. */
export function PeekDivider({ className }: { className?: string }) {
  return <hr className={cn("m-0 border-0 border-t", notion.divider, className)} />;
}

export function PropList({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <dl aria-label={label} className={cn("m-0 flex flex-col text-sm", notion.text)}>
      {children}
    </dl>
  );
}

export function PropRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start">
      <dt className={cn("flex h-8 w-32 shrink-0 items-center gap-2 text-sm sm:w-40", notion.label)}>
        <span aria-hidden className={cn("flex [&_svg]:size-[15px]", notion.icon)}>
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </dt>
      <dd className="m-0 flex min-h-8 min-w-0 flex-1 flex-wrap content-center items-center gap-1.5">{children}</dd>
    </div>
  );
}

/** A select option: a small square-cornered chip. */
export function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-5 min-w-0 max-w-full items-center gap-1.5 rounded-[4px] px-1.5 text-sm leading-5", className)}>
      <span className="truncate">{children}</span>
    </span>
  );
}

/** A request's status as one of those chips. */
export function StatusTag({ status }: { status?: string | null }) {
  const value = normalizeRoadmapStatus(status || "pending");
  return <Tag className={notionChip[STATUS_COLOR[value]].chip}>{statusLabel(value)}</Tag>;
}

export const emptyValue = <span className={notion.placeholder}>Empty</span>;

const CALLOUT = {
  yellow: "bg-[#FBF3DB] dark:bg-[#372E20] [&>svg]:text-[#C39116] dark:[&>svg]:text-[#E0B341]",
  red: "bg-[#FDEBEC] dark:bg-[#332523] [&>svg]:text-[#C4554D] dark:[&>svg]:text-[#E16F64]",
  blue: "bg-[#E7F3F8] dark:bg-[#1D282F] [&>svg]:text-[#337EA9] dark:[&>svg]:text-[#529CCA]",
} as const;

export function Callout({
  tone,
  icon,
  children,
}: {
  tone: keyof typeof CALLOUT;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-start gap-3 rounded-[8px] px-4 py-3.5 [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0", CALLOUT[tone])}>
      {icon}
      <p className={cn("m-0 min-w-0 text-[15px] leading-[23px]", notion.text)}>{children}</p>
    </div>
  );
}

export function Heading({ count, children, aside }: { count?: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
      <h2 className={cn("m-0 text-xl font-semibold leading-7 tracking-[-0.01em]", notion.text)}>{children}</h2>
      {count !== undefined ? <span className={cn("text-sm tabular-nums", notion.faint)}>{count}</span> : null}
      {aside ? <div className="ml-auto flex items-center gap-2">{aside}</div> : null}
    </div>
  );
}

const cellLine = "border-[#E9E9E7] dark:border-white/[0.09]";

export type Column = {
  label: string;
  /** Fixed width in px; the column without one takes what is left. */
  width?: number;
};

/** A small database inside a page: column names, then one ruled line each. */
export function InlineTable({
  columns,
  rows,
}: {
  columns: Column[];
  rows: { key: string; cells: React.ReactNode[]; current?: boolean }[];
}) {
  const cell = (column: Column, index: number) =>
    cn(
      "flex min-w-0 items-center px-2",
      column.width ? "shrink-0" : "flex-1",
      index < columns.length - 1 && cn("border-r", cellLine),
    );
  return (
    <div role="table" className={cn("border-t text-sm", cellLine)}>
      <div role="row" className={cn("flex h-[34px] border-b text-[13px]", cellLine, notion.label)}>
        {columns.map((column, index) => (
          <div key={column.label} role="columnheader" className={cell(column, index)} style={{ width: column.width }}>
            <span className="truncate">{column.label}</span>
          </div>
        ))}
      </div>
      {rows.map((row) => (
        <div
          key={row.key}
          role="row"
          className={cn("flex min-h-[34px] border-b", cellLine, notion.text, row.current && "bg-[#2383E2]/[0.07] dark:bg-[#2383E2]/[0.12]")}
        >
          {columns.map((column, index) => (
            <div key={column.label} role="cell" className={cell(column, index)} style={{ width: column.width }}>
              {row.cells[index]}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className={cn("m-0 border-l-[3px] border-[#37352F] py-0.5 pl-3.5 text-base leading-[26px] wrap-break-word dark:border-[#D4D4D4]", notion.text)}>
      {children}
    </blockquote>
  );
}

/** A heading that folds its text away. */
export function Toggle({
  label,
  children,
  defaultOpen = false,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  /** For the heading row, such as a smaller size inside a section. */
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
        className={cn("-ml-1 flex min-h-[30px] w-full cursor-pointer items-center gap-1.5 rounded-[5px] px-1 text-left text-base font-semibold", notion.text, notion.hover, className)}
      >
        <svg viewBox="0 0 16 16" aria-hidden className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")}>
          <path fill="currentColor" d="M5 3.2 12.2 8 5 12.8Z" />
        </svg>
        <span className="min-w-0 truncate">{label}</span>
      </button>
      {open ? (
        <div id={id} className="pt-1 pb-2 pl-[18px]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export type WeekBar = {
  label: string;
  /** Stacked from the bottom. */
  parts: { value: number; className: string }[];
  title: string;
  /** Written above the column, such as the week an edit landed. */
  marker?: string;
};

/** One column a week. */
export function WeekBars({ bars, height = 96 }: { bars: WeekBar[]; height?: number }) {
  const most = Math.max(1, ...bars.map((bar) => bar.parts.reduce((sum, part) => sum + part.value, 0)));
  const marked = bars.findIndex((bar) => bar.marker);
  return (
    <div>
      <ul className="m-0 flex list-none items-end gap-2 p-0" style={{ height }}>
        {bars.map((bar) => (
          <li key={bar.label} title={bar.title} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className="sr-only">{bar.title}</span>
            <span aria-hidden className="flex flex-col-reverse overflow-hidden rounded-[3px]">
              {bar.parts.map((part, index) =>
                part.value > 0 ? (
                  <span key={index} className={part.className} style={{ height: Math.max(3, (part.value / most) * height) }} />
                ) : null,
              )}
            </span>
            {bar.parts.every((part) => part.value === 0) ? (
              <span aria-hidden className="h-[3px] rounded-[2px] bg-[#37352F]/[0.08] dark:bg-white/[0.08]" />
            ) : null}
          </li>
        ))}
      </ul>
      <div aria-hidden className={cn("relative flex justify-between gap-2 border-t pt-1.5 text-xs", cellLine, notion.faint)}>
        {/* The marker stands under its column, and takes the end label's place if it falls there. */}
        <span className={cn(marked >= 0 && marked < bars.length * 0.25 && "invisible")}>{bars[0]?.label}</span>
        <span className={cn(marked >= bars.length * 0.75 && "invisible")}>{bars.at(-1)?.label}</span>
        {marked >= 0 ? (
          <span
            className={cn("absolute top-1.5 whitespace-nowrap", notion.text)}
            style={
              marked >= bars.length * 0.75
                ? { right: `${((bars.length - 1 - marked) / bars.length) * 100}%` }
                : { left: `${(marked / bars.length) * 100}%` }
            }
          >
            {bars[marked]?.marker}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** An action in a peek's top bar, written as blue text. */
export const textActionClass =
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] px-2 text-sm font-medium text-[#2383E2] transition-colors hover:bg-[#2383E2]/[0.1] focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent dark:text-[#529CCA]";
