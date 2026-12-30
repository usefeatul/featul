"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";
import { PopoverList, PopoverListItem } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { LanguagesIcon, LikeIcon } from "@/components/global/icons";
import { HeaderMenu } from "@/components/requests/ColumnFilters";
import {
  CalendarPropIcon,
  DocPropIcon,
  EyePropIcon,
  PersonPropIcon,
  StatusPropIcon,
} from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { RowLead, TableCheckbox, gridLine, tableInset } from "@/components/requests/table";
import type { HelpAdminArticle } from "../types";
import { ArticleAuthor, ArticleStatusChip } from "./bits";
import { ARTICLE_STATUS_LABELS, useArticleViewState } from "./view";

export const ARTICLE_COLUMNS = {
  article: "min-w-0 flex-1",
  status: "peek-fold hidden w-[124px] shrink-0 md:flex",
  views: "peek-fold hidden w-[96px] shrink-0 justify-end sm:flex",
  helpful: "peek-fold hidden w-[150px] shrink-0 lg:flex",
  author: "peek-fold hidden w-[170px] shrink-0 xl:flex",
  languages: "peek-fold hidden w-[132px] shrink-0 min-[1400px]:flex",
  updated: "flex w-[90px] shrink-0 sm:w-[110px]",
} as const;

type ArticleColumn = keyof typeof ARTICLE_COLUMNS;

export function ArticleCell({
  column,
  last = false,
  className,
  children,
}: {
  column: ArticleColumn;
  last?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5 self-stretch px-2",
        ARTICLE_COLUMNS[column],
        !last && cn("border-r", gridLine),
        className,
      )}
    >
      {children}
    </div>
  );
}

function Check({ on }: { on: boolean }) {
  return on ? <span className="ml-auto pl-3 text-xs">✓</span> : null;
}

function StatusFilter() {
  const { view, setView } = useArticleViewState();
  return (
    <HeaderMenu
      label="Status"
      Icon={StatusPropIcon}
      popoverKey="help-status"
      picked={view.status ? ARTICLE_STATUS_LABELS[view.status] : undefined}
    >
      {(close) => (
        <PopoverList>
          {(["published", "draft"] as const).map((status) => (
            <PopoverListItem
              key={status}
              role="menuitemradio"
              aria-checked={view.status === status}
              onClick={() => {
                setView({ status: view.status === status ? undefined : status });
                close();
              }}
            >
              <ArticleStatusChip status={status} large />
              <Check on={view.status === status} />
            </PopoverListItem>
          ))}
        </PopoverList>
      )}
    </HeaderMenu>
  );
}

function AuthorFilter({ articles }: { articles: HelpAdminArticle[] }) {
  const { view, setView } = useArticleViewState();
  // Only people who have written something here can narrow it.
  const authors = [...new Map(articles.flatMap((article) => article.authors).map((person) => [person.id, person])).values()];
  const picked = view.author ? (authors.find((person) => person.id === view.author)?.name ?? "Author") : undefined;
  return (
    <HeaderMenu label="Authors" Icon={PersonPropIcon} popoverKey="help-author" picked={picked}>
      {(close) => (
        <PopoverList>
          {authors.map((person) => (
            <PopoverListItem
              key={person.id}
              role="menuitemradio"
              aria-checked={view.author === person.id}
              onClick={() => {
                setView({ author: view.author === person.id ? undefined : person.id });
                close();
              }}
            >
              <ArticleAuthor id={person.id} name={person.name} image={person.image} />
              <Check on={view.author === person.id} />
            </PopoverListItem>
          ))}
        </PopoverList>
      )}
    </HeaderMenu>
  );
}

const HEADINGS: {
  column: ArticleColumn;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;
}[] = [
  { column: "article", label: "Article", Icon: DocPropIcon },
  { column: "status", label: "Status", Icon: StatusPropIcon },
  { column: "views", label: "Views", Icon: EyePropIcon },
  { column: "helpful", label: "Helpful", Icon: LikeIcon },
  { column: "author", label: "Authors", Icon: PersonPropIcon },
  { column: "languages", label: "Languages", Icon: LanguagesIcon },
  { column: "updated", label: "Updated", Icon: CalendarPropIcon },
];

/** The row of column names. Status and Author turn into filter menus once Filter is on. */
export function ArticleTableHeader({
  articles,
  isSelecting,
  allSelected,
  onToggleAll,
}: {
  articles: HelpAdminArticle[];
  isSelecting: boolean;
  allSelected: boolean;
  onToggleAll: () => void;
}) {
  const { mode, view } = useArticleViewState();
  return (
    <li
      className={cn(
        "group/head group/row sticky top-0 z-20 flex h-[34px] list-none bg-background text-[13px]",
        tableInset,
        notion.font,
        notion.label,
      )}
    >
      <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
        {HEADINGS.map(({ column, label, Icon }) => (
          <ArticleCell key={column} column={column} last className={cn(column === "views" && "justify-end")}>
            {column === "status" && (mode || view.status) ? (
              <StatusFilter />
            ) : column === "author" && (mode || view.author) ? (
              <AuthorFilter articles={articles} />
            ) : (
              <>
                {column === "article" ? (
                  <RowLead
                    selecting={isSelecting}
                    icon={<Icon className={cn("size-3.5 shrink-0", notion.icon)} />}
                    checkbox={
                      <TableCheckbox
                        checked={allSelected}
                        label={allSelected ? "Clear selection" : "Select all articles"}
                        onCheckedChange={onToggleAll}
                        className={cn(!isSelecting && "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100")}
                      />
                    }
                  />
                ) : (
                  <Icon className={cn("size-3.5 shrink-0", notion.icon)} />
                )}
                <span className="truncate">{label}</span>
              </>
            )}
          </ArticleCell>
        ))}
      </div>
    </li>
  );
}
