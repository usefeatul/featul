"use client";

import React, { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { ArrowUpDownIcon, CrumbSeparatorIcon, FilterIcon, SearchIcon } from "@/components/global/icons";
import PageMenu from "@/components/global/PageMenu";
import PeekDoor from "@/components/global/PeekDoor";
import { notion, notionChip, peekedRowClass, rowButtonClass, type NotionColor } from "@/components/requests/page/notion";
import { ViewTab, toolButton } from "@/components/requests/RequestsPageHead";
import { gridLine, tableInset } from "@/components/requests/table";
import { canPeek, useRequestPeek } from "@/hooks/useRequestPeek";

export type InsightColumn = {
  label: string;
  Icon: ComponentType<{ className?: string; size?: number }>;
  /** Its width, and whether the column folds away beside the peek. */
  className: string;
};

export type InsightRow = {
  /** Kept in `?peek=`. */
  key: string;
  title: string;
  icon: ReactNode;
  /** Where the row goes when there's no room for a peek. */
  href: string;
  /** A small button on hover that goes straight to the work. */
  action?: { label: string; href: string; Icon: ComponentType<{ className?: string }> };
  /** One for each column after the first. */
  cells: ReactNode[];
  /** Compared by the sort options; larger first. */
  sort: Record<string, number>;
};

export type InsightGroup = {
  key: string;
  label: string;
  color: NotionColor;
  icon?: ReactNode;
  /** Ends "2 of 4 …" in the peek's bar. */
  position: string;
  rows: InsightRow[];
  /** Starts folded, such as a pile kept out of the way. */
  folded?: boolean;
  /** Said beside the count while the group is folded. */
  summary?: ReactNode;
};

export type PeekControls = {
  /** "1 of 3 in the changelog" */
  position: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  href: string;
};

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

const toolOn = cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text);

function ToolMenu({
  label,
  icon,
  active,
  options,
  value,
  onPick,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  options: { id: string; label: string }[];
  value: string | null;
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ActionTooltip label={label}>
        <PopoverTrigger asChild>
          <button type="button" aria-pressed={active} className={cn(toolButton, "flex cursor-pointer items-center", active && toolOn)}>
            {icon}
            <span className="peek-label">{label}</span>
          </button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list align="end" className="w-fit min-w-0">
        <PopoverList>
          {options.map((option) => (
            <PopoverListItem
              key={option.id}
              role="menuitemradio"
              aria-checked={value === option.id}
              onClick={() => {
                onPick(option.id);
                setOpen(false);
              }}
            >
              <span className="text-sm">{option.label}</span>
              <span className="ml-auto w-4 pl-2 text-right text-xs">{value === option.id ? "✓" : ""}</span>
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** The split-free primary action in a page's toolbar. */
export const primaryToolClass =
  "ml-1.5 flex h-7 shrink-0 cursor-pointer items-center rounded-[7px] bg-[#2383E2] px-2.5 text-sm font-medium text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)] transition-colors hover:bg-[#0077D4] disabled:cursor-default disabled:opacity-60";

/** The title and toolbar of one of the help center's lists, as on a Notion database. */
export function InsightHead({
  title,
  action,
  tools,
}: {
  title: string;
  action?: ReactNode;
  tools?: ReactNode;
}) {
  return (
    <>
      {/* Small screens name the page in the top bar, so only the action is left to show. */}
      {action ? <div className={cn("flex shrink-0 justify-end px-4 pb-2 sm:px-6 lg:hidden", notion.font)}>{action}</div> : null}
      <div className={cn("peek-inset hidden shrink-0 px-4 pb-2 sm:px-6 lg:block lg:px-10", notion.font)}>
        <div className="flex items-center gap-2.5 pt-1 pb-4">
          <h1 className={cn("m-0 truncate text-[28px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>{title}</h1>
        </div>
        <div className="flex items-center justify-between gap-4 pb-2.5">
          <nav aria-label="Views" className="flex items-center gap-1">
            <ViewTab active icon={<TableViewIcon className="size-3.5" />} onClick={() => undefined}>
              Table
            </ViewTab>
          </nav>
          <div className="flex items-center gap-1">
            {tools}
            <PageMenu />
            {action}
          </div>
        </div>
      </div>
    </>
  );
}

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    onChange("");
    setOpen(false);
  };
  return (
    <div className="flex items-center">
      <ActionTooltip label="Search">
        <button
          type="button"
          aria-label="Search"
          aria-expanded={open}
          // Keeps the box from closing on blur before this click reopens it.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => (open ? close() : setOpen(true))}
          className={cn(toolButton, "flex size-7 cursor-pointer items-center justify-center px-0", open && toolOn)}
        >
          <SearchIcon aria-hidden className="size-4" size={16} />
        </button>
      </ActionTooltip>
      {open ? (
        <input
          autoFocus
          type="search"
          value={value}
          placeholder="Search…"
          aria-label="Search"
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (!value) setOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            close();
          }}
          className={cn(
            "peek-search h-7 w-44 border-0 bg-transparent px-1.5 text-sm outline-none [&::-webkit-search-cancel-button]:hidden",
            "placeholder:text-[#9B9A97] dark:placeholder:text-[#5F5F5F]",
            notion.text,
          )}
        />
      ) : null}
    </div>
  );
}

function Cell({ column, last, className, children }: { column?: InsightColumn; last: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5 self-stretch px-2",
        column ? column.className : "min-w-0 flex-1",
        !last && cn("border-r", gridLine),
        className,
      )}
    >
      {children}
    </div>
  );
}

function Row({
  row,
  columns,
  peeked,
  first,
  onOpen,
  onIntent,
}: {
  row: InsightRow;
  columns: InsightColumn[];
  peeked: boolean;
  first: boolean;
  onOpen: (key: string) => void;
  onIntent?: (key: string) => void;
}) {
  const router = useRouter();
  const open = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!canPeek()) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(row.key);
  };
  return (
    <li className="list-none" onPointerEnter={() => onIntent?.(row.key)}>
      <div className={cn("group/insight relative flex h-(--table-row) text-sm", tableInset, notion.font, notion.text)}>
        <div
          className={cn(
            "relative flex min-w-0 flex-1 border-b",
            first && "border-t",
            gridLine,
            peeked ? peekedRowClass : "group-hover/insight:bg-[#37352F]/[0.025] dark:group-hover/insight:bg-white/[0.025]",
          )}
        >
          <Link
            href={row.href}
            onClick={open}
            aria-current={peeked ? "true" : undefined}
            aria-label={row.title}
            className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2383E2]"
          />
          <Cell last={columns.length === 0} className="gap-2">
            {row.icon}
            <span className="min-w-0 truncate font-medium">{row.title}</span>
            {row.action ? (
              <button
                type="button"
                onClick={() => router.push(row.action!.href)}
                className={cn(rowButtonClass, "group-hover/insight:flex", notion.label)}
              >
                <row.action.Icon aria-hidden className="size-3" />
                {row.action.label}
              </button>
            ) : null}
          </Cell>
          {columns.map((column, index) => (
            <Cell key={column.label} column={column} last={index === columns.length - 1}>
              {row.cells[index]}
            </Cell>
          ))}
        </div>
      </div>
    </li>
  );
}

/**
 * A help center list: a Notion database grouped into two or more piles, with one row open
 * beside it. Filtering, sorting and searching stay in the page, as these lists are short.
 */
export function InsightTable({
  title,
  action,
  column,
  columns,
  groups,
  sorts,
  footer,
  renderPeek,
  prefetch,
}: {
  title: string;
  action?: ReactNode;
  /** The first column, which takes the room the others leave. */
  column: Pick<InsightColumn, "label" | "Icon">;
  columns: InsightColumn[];
  groups: InsightGroup[];
  /** The first is how the rows arrive. */
  sorts: { id: string; label: string }[];
  footer: ReactNode;
  renderPeek: (key: string, controls: PeekControls) => ReactNode;
  /** Reads what a row's peek needs ahead of it opening. */
  prefetch?: (key: string) => void;
}) {
  const { peekSlug: peekKey, openPeek, closePeek } = useRequestPeek();
  const [filter, setFilter] = useState<string | null>(null);
  const [sort, setSort] = useState(sorts[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(
    () => new Set(groups.filter((group) => group.folded).map((group) => group.key)),
  );

  const needle = search.trim().toLowerCase();
  const shown = groups
    .filter((group) => !filter || group.key === filter)
    .map((group) => {
      const rows = needle ? group.rows.filter((row) => row.title.toLowerCase().includes(needle)) : group.rows;
      return { ...group, rows: sort === sorts[0]?.id ? rows : [...rows].sort((a, b) => (b.sort[sort] ?? 0) - (a.sort[sort] ?? 0)) };
    })
    .filter((group) => group.rows.length > 0);
  const ordered = shown.flatMap((group) => group.rows);

  const toggle = (key: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // The peek follows its row even when the filters have hidden it.
  const peekGroup = groups.find((group) => group.rows.some((row) => row.key === peekKey));
  const peekRow = peekGroup?.rows.find((row) => row.key === peekKey);
  const at = ordered.findIndex((row) => row.key === peekKey);
  const inGroup = shown.find((group) => group.key === peekGroup?.key)?.rows ?? peekGroup?.rows ?? [];

  // The rows either side of the open one, so stepping to them is instant.
  const before = at > 0 ? ordered[at - 1]!.key : undefined;
  const after = at >= 0 ? ordered[at + 1]?.key : undefined;
  useEffect(() => {
    if (before) prefetch?.(before);
    if (after) prefetch?.(after);
  }, [before, after]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <InsightHead
        title={title}
        action={action}
        tools={
          <>
            {filter || needle ? (
              <button
                type="button"
                onClick={() => {
                  setFilter(null);
                  setSearch("");
                }}
                className={cn(toolButton, "flex cursor-pointer items-center")}
              >
                Clear
              </button>
            ) : null}
            <ToolMenu
              label="Filter"
              icon={<FilterIcon aria-hidden className="size-4" size={16} />}
              active={Boolean(filter)}
              options={groups.map((group) => ({ id: group.key, label: group.label }))}
              value={filter}
              onPick={(id) => setFilter((current) => (current === id ? null : id))}
            />
            <ToolMenu
              label="Sort"
              icon={<ArrowUpDownIcon aria-hidden className="size-4" />}
              active={sort !== sorts[0]?.id}
              options={sorts}
              value={sort}
              onPick={setSort}
            />
            <Search value={search} onChange={setSearch} />
          </>
        }
      />

      <ul className="m-0 min-w-0 list-none p-0 pb-6">
        <li className={cn("sticky top-0 z-20 flex h-[34px] list-none bg-background text-[13px]", tableInset, notion.font, notion.label)}>
          <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
            <Cell last className="border-r-0">
              <column.Icon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />
              <span className="truncate">{column.label}</span>
            </Cell>
            {columns.map((item) => (
              <Cell key={item.label} column={item} last>
                <item.Icon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />
                <span className="truncate">{item.label}</span>
              </Cell>
            ))}
          </div>
        </li>

        {shown.map((group) => {
          const closed = collapsed.has(group.key);
          const color = notionChip[group.color];
          return (
            <React.Fragment key={group.key}>
              <li className={cn("flex h-11 list-none items-end pb-1.5", tableInset, notion.font)}>
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <ActionTooltip label={`${closed ? "Show" : "Hide"} ${group.label}`}>
                    <button
                      type="button"
                      onClick={() => toggle(group.key)}
                      aria-expanded={!closed}
                      aria-label={`${closed ? "Show" : "Hide"} ${group.label}`}
                      className={cn("-ml-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[5px]", notion.hover, notion.icon)}
                    >
                      <CrumbSeparatorIcon className={cn("size-3 transition-transform", !closed && "rotate-90")} />
                    </button>
                  </ActionTooltip>
                  <h2 className="m-0 flex min-w-0 items-center gap-2 text-sm">
                    <span className={cn("inline-flex h-[22px] min-w-0 items-center gap-1.5 rounded-full px-2 font-medium", color.chip)}>
                      {group.icon ?? <span aria-hidden className={cn("size-2 shrink-0 rounded-full", color.dot)} />}
                      <span className="max-w-72 truncate">{group.label}</span>
                    </span>
                    <span className={cn("tabular-nums", notion.faint)}>{group.rows.length}</span>
                    {closed && group.summary ? <span className={cn("min-w-0 truncate pl-1", notion.faint)}>{group.summary}</span> : null}
                  </h2>
                </div>
              </li>
              {closed
                ? null
                : group.rows.map((row, index) => (
                    <Row
                      key={row.key}
                      row={row}
                      columns={columns}
                      peeked={row.key === peekKey}
                      first={index === 0}
                      onOpen={openPeek}
                      onIntent={prefetch}
                    />
                  ))}
            </React.Fragment>
          );
        })}

        <li className={cn("flex h-9 list-none", tableInset, notion.font)}>
          <div className={cn("flex min-w-0 flex-1 items-center gap-4 overflow-hidden px-2 text-[11px] whitespace-nowrap uppercase", notion.faint)}>
            {ordered.length === 0 && (filter || needle) ? <span className="text-sm normal-case">Nothing matches.</span> : footer}
          </div>
        </li>
      </ul>

      <PeekDoor>
        {peekKey && peekRow && peekGroup ? (
          <React.Fragment key={peekKey}>
            {renderPeek(peekKey, {
              position: `${inGroup.findIndex((row) => row.key === peekKey) + 1} of ${inGroup.length} ${peekGroup.position}`,
              onPrev: at > 0 ? () => openPeek(ordered[at - 1]!.key) : undefined,
              onNext: at >= 0 && at < ordered.length - 1 ? () => openPeek(ordered[at + 1]!.key) : undefined,
              onClose: closePeek,
              href: peekRow.href,
            })}
          </React.Fragment>
        ) : null}
      </PeekDoor>
    </>
  );
}

/**
 * A page's real rows with their titles held back, where the plan doesn't include them (Paper
 * "Gaps 3"): the table's own header, the rows as they are, and a footer saying what's missing.
 */
export function HiddenTable({
  column,
  columns,
  rows,
  footer,
}: {
  column: Pick<InsightColumn, "label" | "Icon">;
  columns: InsightColumn[];
  rows: { key: string; title: ReactNode; icon: ReactNode; cells: ReactNode[] }[];
  footer: ReactNode;
}) {
  return (
    <ul className="m-0 min-w-0 list-none p-0 pb-6">
      <li className={cn("flex h-[34px] list-none bg-background text-[13px]", tableInset, notion.font, notion.label)}>
        <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
          <Cell last className="border-r-0">
            <column.Icon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />
            <span className="truncate">{column.label}</span>
          </Cell>
          {columns.map((item) => (
            <Cell key={item.label} column={item} last>
              <item.Icon className={cn("size-3.5 shrink-0", notion.icon)} size={14} />
              <span className="truncate">{item.label}</span>
            </Cell>
          ))}
        </div>
      </li>
      <li aria-hidden className="h-2.5 list-none" />
      {rows.map((row, index) => (
        <li key={row.key} className="list-none">
          <div className={cn("flex h-(--table-row) text-sm", tableInset, notion.font, notion.text)}>
            <div className={cn("flex min-w-0 flex-1 border-b", index === 0 && "border-t", gridLine)}>
              <Cell last={columns.length === 0} className="gap-2">
                {row.icon}
                {row.title}
              </Cell>
              {columns.map((item, cell) => (
                <Cell key={item.label} column={item} last={cell === columns.length - 1}>
                  {row.cells[cell]}
                </Cell>
              ))}
            </div>
          </div>
        </li>
      ))}
      <li className={cn("flex min-h-9 list-none", tableInset, notion.font)}>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 px-2 py-2 text-[13px] leading-[18px]">{footer}</div>
      </li>
    </ul>
  );
}

/** A number in the footer: "COUNT 7". */
export function FooterCount({ label, value }: { label: string; value: number }) {
  return (
    <span>
      {label} <span className={cn("pl-1 text-[13px] tabular-nums", notion.label)}>{value}</span>
    </span>
  );
}
