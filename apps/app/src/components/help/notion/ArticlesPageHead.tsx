"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator, PopoverTrigger } from "@featul/ui/components/popover";
import {
  ArrowUpDownIcon,
  DomainIcon,
  FilterIcon,
  Plus,
  SearchIcon,
  SparklesIcon,
} from "@/components/global/icons";
import PageMenu from "@/components/global/PageMenu";
import { notion } from "@/components/requests/page/notion";
import { ViewTab, toolButton } from "@/components/requests/RequestsPageHead";
import { workspaceHost } from "@/config/domain";
import { CollectionDialog } from "../CollectionDialog";
import { openHelpImport } from "../HelpImport";
import { HelpCollectionIcon } from "../icons";
import Pricing from "@/components/sidebar/pricing";
import { useHelpTree } from "@/hooks/useHelpTree";
import { useHelpArticleTrends } from "@/hooks/useHelpTrends";
import { CountLockTag, freeCollectionLimit } from "./trends";
import { ARTICLE_SORT_LABELS, useArticleViewState, type ArticleSort } from "./view";

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

const toolOn = cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text);

function SortMenu() {
  const { view, setView } = useArticleViewState();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ActionTooltip label="Sort">
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-pressed={view.sort !== "order"}
            className={cn(toolButton, "flex cursor-pointer items-center", view.sort !== "order" && toolOn)}
          >
            <ArrowUpDownIcon aria-hidden className="size-4" />
            <span className="peek-label">Sort</span>
          </button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list align="end" className="min-w-0 w-fit">
        <PopoverList>
          {(Object.keys(ARTICLE_SORT_LABELS) as ArticleSort[]).map((sort) => (
            <PopoverListItem
              key={sort}
              role="menuitemradio"
              aria-checked={view.sort === sort}
              onClick={() => {
                setView({ sort: sort === "order" ? undefined : sort });
                setOpen(false);
              }}
            >
              <span className="text-sm">{ARTICLE_SORT_LABELS[sort]}</span>
              {/* Rows can only be dragged in the order readers see. */}
              {sort === "order" ? <span className={cn("pl-2 text-xs", notion.faint)}>Drag on</span> : null}
              <span className="ml-auto w-4 pl-2 text-right text-xs">{view.sort === sort ? "✓" : ""}</span>
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** The magnifier opens a box beside it that narrows the table as you type. */
function ArticleSearch() {
  const { view, setView } = useArticleViewState();
  const [open, setOpen] = useState(Boolean(view.search));
  // The URL follows the typing a beat late, so the box keeps its own text.
  const [text, setText] = useState(view.search);
  const [seen, setSeen] = useState(view.search);
  if (view.search !== seen) {
    setSeen(view.search);
    // Cleared from elsewhere.
    if (!view.search) setText("");
  }
  const type = (value: string) => {
    setText(value);
    setView({ q: value || undefined });
  };
  const close = () => {
    type("");
    setOpen(false);
  };
  return (
    <div className="flex items-center">
      <ActionTooltip label="Search articles">
        <button
          type="button"
          aria-label="Search articles"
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
          value={text}
          placeholder="Search articles…"
          aria-label="Search articles"
          onChange={(event) => type(event.target.value)}
          onBlur={() => {
            if (!text) setOpen(false);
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

/** The split "New" button: the left half writes an article, the caret holds the other ways to add. */
function NewArticleButton({ workspaceSlug }: { workspaceSlug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const newArticle = () => router.push(`/workspaces/${workspaceSlug}/help/new`);
  // On the free plan with every collection used, a new one is a plan change: the item says so and opens the plans.
  const { data: trendData } = useHelpArticleTrends(workspaceSlug);
  const { data: tree } = useHelpTree(workspaceSlug);
  const collections = tree?.collections.length ?? 0;
  const collectionsFull =
    Boolean(trendData && !trendData.allowed) && freeCollectionLimit !== null && collections >= freeCollectionLimit;
  const half = "flex h-7 cursor-pointer items-center text-white transition-colors hover:bg-[#0077D4]";
  const pick = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <div className="ml-1.5 flex items-stretch overflow-hidden rounded-[7px] bg-[#2383E2] shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]">
      <button type="button" onClick={newArticle} className={cn(half, "px-2.5 text-sm font-medium")}>
        New
      </button>
      <span aria-hidden className="w-px bg-white/35" />
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="More ways to add">
          <PopoverTrigger asChild>
            <button type="button" aria-label="More ways to add" className={cn(half, "px-1.5")}>
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5">
                <path fill="currentColor" d="M6.5 9h11a.6.6 0 0 1 .45 1l-5.5 6.1a.6.6 0 0 1-.9 0L6.05 10a.6.6 0 0 1 .45-1Z" />
              </svg>
            </button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="end" className="min-w-0 w-fit">
          <PopoverList>
            <PopoverListItem role="menuitem" onClick={pick(newArticle)}>
              <Plus className="size-4" />
              <span className="text-sm">New article</span>
            </PopoverListItem>
            <PopoverListItem
              role="menuitem"
              onClick={pick(() => (collectionsFull ? setPlansOpen(true) : setCreating(true)))}
            >
              <HelpCollectionIcon icon="book" className={cn("size-4", collectionsFull && "opacity-60")} />
              <span className={cn("text-sm", collectionsFull && notion.faint)}>New collection</span>
              {collectionsFull && freeCollectionLimit !== null ? (
                <>
                  <CountLockTag count={collections} limit={freeCollectionLimit} className="ml-auto" />
                  <span className="sr-only">
                    . {collections} of {freeCollectionLimit} collections used. View plans
                  </span>
                </>
              ) : null}
            </PopoverListItem>
            <PopoverSeparator />
            <PopoverListItem role="menuitem" onClick={pick(openHelpImport)}>
              <SparklesIcon className="size-4" />
              <span className="text-sm">Draft from your website</span>
            </PopoverListItem>
          </PopoverList>
        </PopoverContent>
      </Popover>
      <CollectionDialog open={creating} onOpenChange={setCreating} workspaceSlug={workspaceSlug} />
      {collectionsFull ? (
        <Pricing slug={workspaceSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}
    </div>
  );
}

/** The help center as a Notion database page: a title, then its views and tools. Desktop only. */
export default function ArticlesPageHead() {
  const { slug, mode, toggleMode, isFiltering, clearAll } = useArticleViewState();
  const filterOn = mode || isFiltering;

  return (
    <div className={cn("hidden lg:block", notion.font)}>
      <div className="flex items-center gap-2.5 pt-1 pb-4">
        <h1 className={cn("m-0 truncate text-[28px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>
          Help Center
        </h1>
      </div>
      <div className="flex items-center justify-between gap-4 pb-2.5">
        <nav aria-label="Views" className="flex items-center gap-1">
          <ViewTab active icon={<TableViewIcon className="size-3.5" />} onClick={() => undefined}>
            Table
          </ViewTab>
          <ViewTab active={false} external tooltip="Open the public page" icon={<DomainIcon className="size-3.5" />} href={`https://${workspaceHost(slug)}/help`}>
            <span className="peek-label">Public page</span>
          </ViewTab>
        </nav>
        <div className="flex items-center gap-1">
          {isFiltering ? (
            <button type="button" onClick={clearAll} className={cn(toolButton, "flex cursor-pointer items-center")}>
              Clear
            </button>
          ) : null}
          {/* Turns the table's column names into filter menus. */}
          <ActionTooltip label="Filter">
            <button
              type="button"
              onClick={toggleMode}
              aria-pressed={mode}
              className={cn(toolButton, "flex cursor-pointer items-center", filterOn && toolOn)}
            >
              <FilterIcon aria-hidden className="size-4" size={16} />
              <span className="peek-label">Filter</span>
            </button>
          </ActionTooltip>
          <SortMenu />
          <ArticleSearch />
          <PageMenu />
          <NewArticleButton workspaceSlug={slug} />
        </div>
      </div>
    </div>
  );
}
