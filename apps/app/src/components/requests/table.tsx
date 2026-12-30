"use client";

import { useRef, type ComponentType, type ReactNode, type SVGProps } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Checkbox } from "@featul/ui/components/checkbox";
import {
  BoardPropIcon,
  CalendarPropIcon,
  CommentPropIcon,
  DocPropIcon,
  PersonPropIcon,
  StatusPropIcon,
  TagsPropIcon,
  VotesPropIcon,
} from "./page/icons";
import { notion } from "./page/notion";
import ColumnFilter, { useColumnMenu, type FilterColumn } from "./ColumnFilters";

/**
 * The request list as a Notion database (Paper "Table 1 · Notion database").
 * Header, rows and the count row share these widths, so the columns line up.
 */
export const COLUMNS = {
  request: "min-w-0 flex-1",
  status: "peek-fold-roadmap hidden w-[124px] shrink-0 md:flex",
  board: "peek-fold hidden w-[124px] shrink-0 lg:flex",
  tags: "peek-fold hidden w-[180px] shrink-0 xl:flex",
  votes: "peek-end w-[76px] shrink-0 justify-end",
  replies: "peek-fold hidden w-[86px] shrink-0 justify-end sm:flex",
  author: "peek-fold hidden w-[150px] shrink-0 lg:flex",
  created: "peek-fold hidden w-[104px] shrink-0 2xl:flex",
  updated: "peek-fold hidden w-[104px] shrink-0 lg:flex",
} as const;

export type ColumnKey = keyof typeof COLUMNS;

/** The table's own lines: lighter than the page divider, like Notion's grid. */
export const gridLine = "border-[#EDECE9] dark:border-white/[0.07]";

/**
 * The same room on both sides, so the table sits centred. Rows keep their checkbox in the place
 * of their own icon (RowLead), so there is no gutter for it on the left. Narrowed by a side peek
 * or the inbox, both sides tighten together (globals.css, `peek-inset`).
 */
export const tableInset = "peek-inset px-4 sm:px-6 lg:px-10";

/**
 * A row's icon with its checkbox in the same spot (Paper "Centered content" B, like Linear):
 * the box takes the icon's place on hover, on focus and while selecting. The row needs the
 * `group/row` class. Phones have no checkbox (TableCheckbox), so the icon stays there.
 */
export function RowLead({
  icon,
  checkbox,
  selecting,
}: {
  icon: ReactNode;
  checkbox?: ReactNode;
  /** Every row shows its box while selecting. */
  selecting: boolean;
}) {
  if (!checkbox) return <>{icon}</>;
  return (
    <span className="group/lead relative z-10 grid shrink-0 place-items-center *:col-start-1 *:row-start-1">
      <span
        className={cn(
          "inline-flex",
          selecting
            ? "sm:invisible"
            : "sm:group-hover/row:invisible sm:group-has-[[role=checkbox]:focus-visible]/lead:invisible",
        )}
      >
        {icon}
      </span>
      {checkbox}
    </span>
  );
}

/** One cell: a flex box with the column's width and a line on its right. */
export function Cell({
  column,
  last = false,
  className,
  children,
}: {
  column: ColumnKey;
  last?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5 self-stretch px-2",
        COLUMNS[column],
        !last && cn("border-r", gridLine),
        className,
      )}
    >
      {children}
    </div>
  );
}

type IconType = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;

const HEADINGS: { column: ColumnKey; label: string; Icon: IconType }[] = [
  { column: "request", label: "Request", Icon: DocPropIcon },
  { column: "status", label: "Status", Icon: StatusPropIcon },
  { column: "board", label: "Board", Icon: BoardPropIcon },
  { column: "tags", label: "Tags", Icon: TagsPropIcon },
  { column: "votes", label: "Votes", Icon: VotesPropIcon },
  { column: "replies", label: "Replies", Icon: CommentPropIcon },
  { column: "author", label: "Author", Icon: PersonPropIcon },
  { column: "created", label: "Created", Icon: CalendarPropIcon },
];

/** The roadmap follows work moving along, so it says when each last moved rather than who asked. */
const ROADMAP_HEADINGS: typeof HEADINGS = [
  ...HEADINGS.filter(({ column }) => column !== "author" && column !== "created"),
  { column: "updated", label: "Updated", Icon: CalendarPropIcon },
];

/** Notion's small square checkbox, blue once ticked. */
export function TableCheckbox({
  checked,
  label,
  onCheckedChange,
  className,
}: {
  checked: boolean;
  label: string;
  onCheckedChange: (checked: boolean, event?: { shiftKey?: boolean }) => void;
  className?: string;
}) {
  // The click comes before the change, so it can say whether shift was held for a range.
  const shift = useRef(false);
  return (
    <Checkbox
      checked={checked}
      aria-label={label}
      onCheckedChange={(value) => onCheckedChange(Boolean(value), { shiftKey: shift.current })}
      onClick={(event) => {
        event.stopPropagation();
        shift.current = event.shiftKey;
      }}
      className={cn(
        "relative z-10 size-3.5 cursor-pointer rounded-[3px] max-sm:hidden border-[#C7C6C4] bg-white shadow-none data-[checked]:border-transparent data-[checked]:bg-[#2383E2] dark:border-white/25 dark:bg-transparent dark:data-[checked]:bg-[#2383E2]",
        className,
      )}
    />
  );
}

const FILTERABLE: Partial<Record<ColumnKey, FilterColumn>> = {
  status: "status",
  board: "board",
  tags: "tags",
  author: "author",
  votes: "votes",
  created: "created",
};

/** A column name: plain, or a filter menu once the Filter button asks for one. */
function HeadingLabel({ column, label, Icon }: { column: FilterColumn | undefined; label: string; Icon: IconType }) {
  const showMenu = useColumnMenu(column ?? "status");
  if (column && showMenu) return <ColumnFilter column={column} label={label} Icon={Icon} />;
  return (
    <>
      <Icon className={cn("size-3.5 shrink-0", notion.icon)} />
      <span className="truncate">{label}</span>
    </>
  );
}

/** Below xl the Tags column is hidden, so its menu sits beside "Request" instead. */
function NarrowTagsFilter() {
  if (!useColumnMenu("tags")) return null;
  return (
    <span className="ml-auto flex min-w-0 xl:hidden">
      <ColumnFilter column="tags" label="Tags" Icon={TagsPropIcon} popoverKey="column-tags-narrow" />
    </span>
  );
}

/** The row of column names, with the select-all box in place of the first one's icon. */
export function TableHeader({
  isSelecting,
  allSelected,
  onToggleAll,
  roadmap = false,
}: {
  isSelecting: boolean;
  allSelected: boolean;
  onToggleAll: () => void;
  /** The roadmap's columns. Its filters live in the page head, so names here are only names. */
  roadmap?: boolean;
}) {
  return (
    <li
      className={cn(
        "group/head group/row sticky top-0 z-20 flex h-[34px] list-none bg-background text-[13px]",
        tableInset,
        notion.font,
        notion.label,
      )}
    >
      {/* Option C: the column names sit on a soft band, with no lines above the rows. */}
      <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
        {(roadmap ? ROADMAP_HEADINGS : HEADINGS).map(({ column, label, Icon }) => (
          <Cell
            key={column}
            column={column}
            last
            className={cn(column === "votes" || column === "replies" ? "justify-end" : undefined)}
          >
            {column === "request" ? (
              <>
                <RowLead
                  selecting={isSelecting}
                  icon={<Icon className={cn("size-3.5 shrink-0", notion.icon)} />}
                  checkbox={
                    <TableCheckbox
                      checked={allSelected}
                      label={allSelected ? "Clear selection" : "Select all loaded requests"}
                      onCheckedChange={onToggleAll}
                      className={cn(!isSelecting && "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100")}
                    />
                  }
                />
                <span className="truncate">{label}</span>
              </>
            ) : (
              <HeadingLabel column={roadmap ? undefined : FILTERABLE[column]} label={label} Icon={Icon} />
            )}
            {column === "request" && !roadmap ? <NarrowTagsFilter /> : null}
          </Cell>
        ))}
      </div>
    </li>
  );
}

/** A Notion select chip: small, square-cornered, tinted. */
export function TableChip({
  className,
  title,
  children,
}: {
  className: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-5 min-w-0 shrink items-center gap-1 rounded-[3px] px-1.5 text-xs leading-none whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}
