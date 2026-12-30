"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import {
  ArrowUpDownIcon,
  ChangelogIcon,
  FilterIcon,
  DomainIcon,
  NotraIcon,
  Plus,
} from "@/components/global/icons";
import PageMenu from "@/components/global/PageMenu";
import { notion } from "@/components/requests/page/notion";
import { ViewTab, toolButton } from "@/components/requests/RequestsPageHead";
import { workspaceHost } from "@/config/domain";
import { CHANGELOG_SORT_LABELS, type ChangelogSort } from "@/lib/changelog/view";
import ImportNotraDialog from "../ImportNotraDialog";
import { useChangelogViewState } from "./view-state";

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

function SortMenu() {
  const { view, setView } = useChangelogViewState();
  const [open, setOpen] = useState(false);
  const sorted = view.sort !== "newest";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-pressed={sorted}
          className={cn(
            toolButton,
            "flex cursor-pointer items-center",
            sorted && cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text),
          )}
        >
          <ArrowUpDownIcon aria-hidden className="size-4" />
          <span className="peek-label">Sort</span>
        </button>
      </PopoverTrigger>
      <PopoverContent list align="end" className="min-w-0 w-fit">
        <PopoverList>
          {(Object.keys(CHANGELOG_SORT_LABELS) as ChangelogSort[]).map((sort) => (
            <PopoverListItem
              key={sort}
              role="menuitemradio"
              aria-checked={view.sort === sort}
              onClick={() => {
                setView({ sort: sort === "newest" ? undefined : sort });
                setOpen(false);
              }}
            >
              <span className="text-sm">{CHANGELOG_SORT_LABELS[sort]}</span>
              {view.sort === sort ? <span className="ml-auto text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** The split "New" button: the left half writes an entry, the caret also offers the Notra import. */
function NewEntryButton({ workspaceSlug }: { workspaceSlug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Mounted once asked for, and kept, so it can fade out when closed.
  const [notra, setNotra] = useState<boolean | null>(null);
  const newEntry = () => router.push(`/workspaces/${workspaceSlug}/changelog/new`);
  const half = "flex h-7 cursor-pointer items-center text-white transition-colors hover:bg-[#0077D4]";
  return (
    <div className="ml-1.5 flex items-stretch overflow-hidden rounded-[7px] bg-[#2383E2] shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]">
      <button type="button" onClick={newEntry} className={cn(half, "px-2.5 text-sm font-medium")}>
        New
      </button>
      <span aria-hidden className="w-px bg-white/35" />
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="More ways to add">
          <PopoverTrigger asChild>
            <button type="button" aria-label="More ways to add an entry" className={cn(half, "px-1.5")}>
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5">
                <path fill="currentColor" d="M6.5 9h11a.6.6 0 0 1 .45 1l-5.5 6.1a.6.6 0 0 1-.9 0L6.05 10a.6.6 0 0 1 .45-1Z" />
              </svg>
            </button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="end" className="min-w-0 w-fit">
          <PopoverList>
            <PopoverListItem role="menuitem" onClick={newEntry}>
              <Plus className="size-4" />
              <span className="text-sm">New entry</span>
            </PopoverListItem>
            <PopoverListItem
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setNotra(true);
              }}
            >
              <NotraIcon className="size-4" />
              <span className="text-sm">Import from Notra</span>
            </PopoverListItem>
          </PopoverList>
        </PopoverContent>
      </Popover>
      {notra === null ? null : (
        <ImportNotraDialog workspaceSlug={workspaceSlug} open={notra} onOpenChange={setNotra} />
      )}
    </div>
  );
}

/** The changelog as a Notion database page: a title, then its views and tools. Desktop only. */
export default function ChangelogPageHead() {
  const { slug, mode, toggleMode, isFiltering, clearAll } = useChangelogViewState();
  const filterOn = mode || isFiltering;

  return (
    <div className={cn("hidden lg:block", notion.font)}>
      <div className="flex items-center gap-2.5 pt-12 pb-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-[#2383E2] text-white">
          <ChangelogIcon aria-hidden className="size-[18px]" />
        </span>
        <h1 className={cn("m-0 truncate text-[32px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>
          Changelog
        </h1>
      </div>
      <div className="flex items-center justify-between gap-4 pb-2.5">
        <nav aria-label="Views" className="flex items-center gap-1">
          <ViewTab active icon={<TableViewIcon className="size-3.5" />} onClick={() => undefined}>
            Table
          </ViewTab>
          <ViewTab active={false} external icon={<DomainIcon className="size-3.5" />} href={`https://${workspaceHost(slug)}/changelog`}>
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
          <button
            type="button"
            onClick={toggleMode}
            aria-pressed={mode}
            className={cn(
              toolButton,
              "flex cursor-pointer items-center",
              filterOn && cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text),
            )}
          >
            <FilterIcon aria-hidden className="size-4" size={16} />
            <span className="peek-label">Filter</span>
          </button>
          <SortMenu />
          <PageMenu />
          <NewEntryButton workspaceSlug={slug} />
        </div>
      </div>
    </div>
  );
}
