"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { PopoverList, PopoverSeparator, Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { helpLocale, sortByLocale } from "@featul/api/help/locales";
import { ContextMenuItem, CONTEXT_MENU_DESTRUCTIVE_CLASS } from "@/components/global/ContextMenuItem";
import { ContextMenuShell } from "@/components/global/ContextMenuShell";
import {
  ChangelogDraftIcon,
  ChangelogPublishedIcon,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  CrumbSeparatorIcon,
  EditIcon,
  NoCollectionIcon,
  Plus,
  TrashIcon,
} from "@/components/global/icons";
import { DotsIcon, ExpandIcon, SidePeekIcon } from "@/components/requests/page/icons";
import { notion, peekedRowClass, rowButtonClass } from "@/components/requests/page/notion";
import { RowLead, TableCheckbox, gridLine, tableInset } from "@/components/requests/table";
import type { SelectionToggleMeta } from "@/components/selection/Row";
import { dragSlotClass } from "@/components/roadmap/RowDrag";
import { useContextMenuPosition } from "@/hooks/useContextMenuPosition";
import { canPeek } from "@/hooks/useRequestPeek";
import { HelpCollectionIcon } from "../icons";
import type { HelpArticleTrend } from "@featul/api/help/analytics";
import { helpfulRatio, type HelpAdminArticle, type HelpAdminCollection, type HelpArticleLanguage } from "../types";
import { AuthorFaces, authorNames } from "./authors";
import { ArticleStatusChip, ArticleStatusIcon, Helpful, ShortDay } from "./bits";
import { FullLockTag, LockedHelpfulChange, ViewsCell } from "./trends";
import { LanguageFlag } from "./flags";
import { ArticleCell } from "./columns";
import { ARTICLE_STATUS_LABELS } from "./view";
import { PeekTip } from "@/components/requests/page/PeekTip";

export type Move = "top" | "up" | "down" | "bottom";

/** Which ways an item can still go; both true for the only one in its list. */
export type Edges = { first: boolean; last: boolean };

function MoveItems({ edges, onMove }: { edges: Edges; onMove: (move: Move) => void }) {
  return (
    <>
      <ContextMenuItem icon={<ChevronsUp className="size-4" />} label="Move to top" onClick={() => onMove("top")} disabled={edges.first} />
      <ContextMenuItem icon={<ChevronDown className="size-4 rotate-180" />} label="Move up" onClick={() => onMove("up")} disabled={edges.first} />
      <ContextMenuItem icon={<ChevronDown className="size-4" />} label="Move down" onClick={() => onMove("down")} disabled={edges.last} />
      <ContextMenuItem icon={<ChevronsDown className="size-4" />} label="Move to bottom" onClick={() => onMove("bottom")} disabled={edges.last} />
    </>
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 10 16" aria-hidden className="h-3.5 w-2.5">
      {[3, 8, 13].map((y) => (
        <React.Fragment key={y}>
          <circle cx="2.5" cy={y} r="1.4" fill="currentColor" />
          <circle cx="7.5" cy={y} r="1.4" fill="currentColor" />
        </React.Fragment>
      ))}
    </svg>
  );
}

const fullMenu = "max-h-[70vh] sm:max-h-[70vh]";

type ArticleRowProps = {
  article: HelpAdminArticle;
  /** Recent views, on plans with help center analytics. */
  trend?: HelpArticleTrend;
  /** Set on plans without analytics: each Helpful cell then hints at the change since the last edit. */
  lockedSlug?: string;
  href: string;
  selectionIndex: number;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void;
  onStartSelecting: () => void;
  isPeeked: boolean;
  isFirst: boolean;
  draggable: boolean;
  /** Set only in help center order, where moving a row means something. */
  edges?: Edges;
  onOpen: (articleId: string) => void;
  onOpenPage: (articleId: string) => void;
  onToggleStatus: (article: HelpAdminArticle) => void;
  /** The free plan has no room to publish: Publish shows a lock (the table opens the plans). */
  publishLocked?: boolean;
  onMove: (articleId: string, move: Move) => void;
  onDelete: (article: HelpAdminArticle) => void;
};

export function ArticleRow({
  article,
  trend,
  lockedSlug,
  href,
  selectionIndex,
  isSelecting = false,
  isSelected = false,
  onToggle,
  onStartSelecting,
  isPeeked,
  isFirst,
  draggable,
  edges,
  onOpen,
  onOpenPage,
  onToggleStatus,
  publishLocked = false,
  onMove,
  onDelete,
}: ArticleRowProps) {
  const menu = useContextMenuPosition();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: article.id, disabled: !draggable });
  const onMouseDown = listeners?.onMouseDown as React.MouseEventHandler<HTMLLIElement> | undefined;
  const title = article.title || "Untitled";
  const published = article.status === "published";
  const helpful = helpfulRatio(article);

  // A click opens the side peek; once rows are picked, shift or ⌘ click adds to them.
  const openPeek = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSelecting && (event.shiftKey || event.metaKey || event.ctrlKey || !canPeek())) {
      event.preventDefault();
      onToggle?.(!isSelected, { shiftKey: event.shiftKey });
      return;
    }
    if (!canPeek()) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(article.id);
  };

  const run = (fn: () => void) => () => {
    menu.close();
    fn();
  };

  return (
    <li
      ref={setNodeRef}
      data-row={article.id}
      data-request-select-index={isSelecting ? selectionIndex : undefined}
      className={cn("list-none", isDragging && dragSlotClass)}
      // The browser would drag the row's link itself and take the pointer away.
      onDragStart={(event) => event.preventDefault()}
      // Menus opened from the row bubble here too; only the row itself drags.
      onMouseDown={(event) => {
        if (event.currentTarget.contains(event.target as Node)) onMouseDown?.(event);
      }}
    >
      <ContextMenuShell
        open={menu.open}
        onOpenChange={menu.handleOpenChange}
        position={menu.position}
        onContextMenu={menu.openAt}
        className={cn("group/article group/row relative flex h-(--table-row) text-sm", tableInset, notion.font, notion.text, isSelecting && "select-none")}
        menu={
          // Every action in view: the usual list height would hide Delete.
          <PopoverList className={fullMenu}>
            <ContextMenuItem icon={<SidePeekIcon className="size-4" />} label="Open" onClick={run(() => (!canPeek() ? onOpenPage(article.id) : isPeeked ? undefined : onOpen(article.id)))} />
            <ContextMenuItem icon={<ExpandIcon className="size-4" />} label="Open full page" onClick={run(() => onOpenPage(article.id))} />
            <ContextMenuItem
              icon={published ? <ChangelogDraftIcon className="size-4" /> : <ChangelogPublishedIcon className="size-4" />}
              label={published ? "Unpublish" : "Publish"}
              onClick={run(() => onToggleStatus(article))}
              trailing={!published && publishLocked ? <span className="ml-auto pl-3"><FullLockTag /></span> : undefined}
            />
            {edges ? (
              <>
                <PopoverSeparator />
                <MoveItems edges={edges} onMove={(move) => run(() => onMove(article.id, move))()} />
              </>
            ) : null}
            <PopoverSeparator />
            <ContextMenuItem
              icon={<TrashIcon className="size-4" />}
              label="Delete"
              onClick={run(() => onDelete(article))}
              className={CONTEXT_MENU_DESTRUCTIVE_CLASS}
            />
          </PopoverList>
        }
      >
        <div
          data-row-body
          className={cn(
            "relative flex min-w-0 flex-1 border-b",
            isFirst && "border-t",
            gridLine,
            isSelected
              ? "bg-[#2383E2]/[0.07] dark:bg-[#2383E2]/[0.14]"
              : isPeeked
                ? peekedRowClass
                : "group-hover/article:bg-[#37352F]/[0.025] dark:group-hover/article:bg-white/[0.025]",
          )}
        >
          <Link
            href={href}
            onClick={openPeek}
            draggable={false}
            aria-current={isPeeked ? "true" : undefined}
            aria-label={title}
            className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2383E2]"
          />
          {draggable ? (
            // Drag the row anywhere; the grip only says so, in the margin left of the table.
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute right-full top-1/2 mr-1 hidden -translate-y-1/2 cursor-grab opacity-0 group-hover/article:opacity-100 sm:block",
                notion.icon,
              )}
            >
              <GripIcon />
            </span>
          ) : null}
          <ArticleCell column="article" className="gap-2">
            <RowLead
              selecting={isSelecting}
              icon={
                <span title={ARTICLE_STATUS_LABELS[article.status]} className="inline-flex shrink-0">
                  <ArticleStatusIcon status={article.status} className="size-3.5" />
                </span>
              }
              checkbox={
                <TableCheckbox
                  checked={isSelected}
                  label={isSelected ? "Deselect article" : "Select article"}
                  onCheckedChange={(checked, meta) => {
                    if (!isSelecting) onStartSelecting();
                    onToggle?.(checked, meta);
                  }}
                  className={cn(!isSelecting && "opacity-0 group-hover/article:opacity-100 focus-visible:opacity-100")}
                />
              }
            />
            <span className="min-w-0 shrink truncate font-medium">{title}</span>
            <PeekTip>
              <Link
                href={href}
                onClick={openPeek}
                tabIndex={-1}
                aria-hidden
                className={cn(
                  rowButtonClass,
                  "group-hover/article:flex",
                  notion.label,
                )}
              >
                <SidePeekIcon className="size-3" />
                OPEN
              </Link>
            </PeekTip>
          </ArticleCell>
          <ArticleCell column="status">
            <ArticleStatusChip status={article.status} />
          </ArticleCell>
          <ArticleCell column="views">
            <ViewsCell article={article} trend={trend} />
          </ArticleCell>
          <ArticleCell column="helpful">
            <Helpful article={article} votes />
            {lockedSlug && helpful !== null ? <LockedHelpfulChange workspaceSlug={lockedSlug} ratio={helpful} /> : null}
          </ArticleCell>
          <ArticleCell column="author" className="gap-2">
            <AuthorFaces people={article.authors} />
            <span className="min-w-0 truncate">{authorNames(article.authors)}</span>
          </ArticleCell>
          <ArticleCell column="languages">
            <Languages languages={article.languages} />
          </ArticleCell>
          <ArticleCell column="updated" last>
            <ShortDay value={article.updatedAt} className={cn("truncate", notion.label)} />
          </ArticleCell>
        </div>
      </ContextMenuShell>
    </li>
  );
}

/** English, the first few translations, and how many need another look. */
function Languages({ languages }: { languages: HelpArticleLanguage[] }) {
  const sorted = sortByLocale(languages);
  const outdated = languages.filter((language) => language.outdated).length;
  const names = ["en", ...sorted.map((language) => language.locale)].map((code) => helpLocale(code).english).join(", ");
  return (
    <span className="flex min-w-0 items-center gap-1" title={names}>
      <span className="sr-only">{names}</span>
      <LanguageFlag locale="en" />
      {sorted.slice(0, 3).map((language) => (
        <LanguageFlag
          key={language.locale}
          locale={language.locale}
          // A draft isn't readable yet.
          className={language.status === "draft" ? "opacity-40" : undefined}
        />
      ))}
      {sorted.length > 3 ? <span className={cn("text-xs tabular-nums", notion.faint)}>+{sorted.length - 3}</span> : null}
      {outdated ? (
        <span className="flex items-center gap-1 pl-1 text-xs tabular-nums text-[#C99A4B]" title={`${outdated} out of date`}>
          <span aria-hidden className="size-1.5 rounded-[999px] bg-[#C99A4B]" />
          {outdated}
          <span className="sr-only">out of date</span>
        </span>
      ) : null}
    </span>
  );
}

const groupAction = cn(
  "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[5px] data-[state=open]:bg-[#37352F]/[0.06] dark:data-[state=open]:bg-white/[0.055]",
  notion.hover,
  notion.icon,
);

/** Opens one collection of the table: a toggle, its name as a pill, its count and what it is for. */
export function CollectionHeader({
  collection,
  count,
  collapsed,
  newHref,
  edges,
  onToggle,
  onEdit,
  onMove,
  onDelete,
}: {
  /** Null for the articles without one. */
  collection: HelpAdminCollection | null;
  count: number;
  collapsed: boolean;
  newHref: string;
  edges: Edges;
  onToggle: () => void;
  onEdit: () => void;
  onMove: (move: Move) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const name = collection?.name ?? "No collection";
  const description = collection ? collection.description : "Shown at the bottom of the help center";
  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <li className={cn("group/collection flex h-11 list-none items-end pb-1.5", tableInset, notion.font)}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <ActionTooltip label={`${collapsed ? "Show" : "Hide"} ${name}`}>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Show" : "Hide"} ${name}`}
            className={cn("-ml-1", groupAction)}
          >
            <CrumbSeparatorIcon className={cn("size-3 transition-transform", !collapsed && "rotate-90")} />
          </button>
        </ActionTooltip>
        <h2 className={cn("m-0 flex min-w-0 shrink-0 items-center gap-2 text-sm", notion.text)}>
          <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-[#37352F]/[0.07] pr-2 pl-1.5 font-medium dark:bg-white/[0.07]">
            {collection ? (
              <HelpCollectionIcon icon={collection.icon} className="size-3 shrink-0 text-[#4A9BEA]" />
            ) : (
              <NoCollectionIcon className="size-3 shrink-0 text-[#4A9BEA]" />
            )}
            <span className="max-w-48 truncate">{name}</span>
          </span>
          <span className={cn("font-normal tabular-nums", notion.faint)}>{count}</span>
        </h2>
        {description ? (
          <p className={cn("m-0 ml-2 hidden min-w-0 truncate text-[13px] sm:block", notion.placeholder)}>{description}</p>
        ) : null}
        <div className="ml-auto flex shrink-0 items-center gap-0.5 pr-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover/collection:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100">
          <ActionTooltip label={`New article in ${name}`}>
            <Link href={newHref} aria-label={`New article in ${name}`} className={groupAction}>
              <Plus className="size-3.5" />
            </Link>
          </ActionTooltip>
          {collection ? (
            <Popover open={open} onOpenChange={setOpen}>
              <ActionTooltip label="Collection actions">
                <PopoverTrigger asChild>
                  <button type="button" aria-label={`${name} actions`} className={groupAction}>
                    <DotsIcon className="size-3.5" />
                  </button>
                </PopoverTrigger>
              </ActionTooltip>
              <PopoverContent list align="end" className="w-max min-w-0">
                <PopoverList className={fullMenu}>
                  <ContextMenuItem icon={<EditIcon className="size-4" />} label="Edit collection" onClick={run(onEdit)} />
                  <PopoverSeparator />
                  <MoveItems edges={edges} onMove={(move) => run(() => onMove(move))()} />
                  <PopoverSeparator />
                  <ContextMenuItem
                    icon={<TrashIcon className="size-4" />}
                    label="Delete collection"
                    onClick={run(onDelete)}
                    className={CONTEXT_MENU_DESTRUCTIVE_CLASS}
                  />
                </PopoverList>
              </PopoverContent>
            </Popover>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** The last line of a collection. */
export function NewArticleRow({ href }: { href: string }) {
  return (
    <li className={cn("flex h-[34px] list-none", tableInset, notion.font)}>
      <Link
        href={href}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 border-b px-2 text-sm hover:bg-[#37352F]/[0.03] dark:hover:bg-white/[0.03]",
          gridLine,
          notion.faint,
        )}
      >
        <Plus aria-hidden className="size-3.5" />
        New article
      </Link>
    </li>
  );
}
