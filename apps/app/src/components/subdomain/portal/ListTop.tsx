"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CheckIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import CreatePostModal from "../CreatePostModal";
import { boardDotClass } from "../DomainSidebar";
import { usePortalData } from "../PortalDataProvider";

type Order = "likes" | "newest" | "oldest";

const SORTS: Array<{ value: Order; label: string }> = [
  { value: "likes", label: "Top" },
  { value: "newest", label: "New" },
  { value: "oldest", label: "Oldest" },
];

/** "What would make Hiyaly better?": opens the idea composer, on the board being shown. */
export function IdeaComposer({ selectedBoard }: { selectedBoard?: string }) {
  const data = usePortalData();
  const [open, setOpen] = React.useState(false);
  // Named only when a board is being shown; from "All feedback" the composer asks which.
  const index = data.boards.findIndex((b) => b.slug === selectedBoard);
  const board = index >= 0 ? data.boards[index] : undefined;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "mt-1 flex w-full cursor-text flex-col gap-3.5 rounded-[10px] border bg-background pt-3.5 pr-2.5 pb-2.5 pl-4 text-left",
          "shadow-[0_1px_2px_rgba(15,15,15,0.04)] transition-colors hover:border-[#DCDCD9] focus-visible:outline-2 focus-visible:outline-ring dark:hover:border-white/[0.16]",
          notion.divider,
          notion.font,
        )}
      >
        <span className={cn("text-[15px] leading-[18px]", notion.faint)}>What would make {data.workspaceName} better?</span>
        <span className="flex items-center gap-1">
          <span aria-hidden className="flex size-7 shrink-0 items-center justify-center">
            <svg viewBox="0 0 24 24" className="size-4 text-[#B4B4B0] dark:text-[#6A6A6A]">
              <rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" />
              <circle cx="9" cy="10" r="2" className="fill-background" />
              <path d="M5 18l5-5 3 3 2-2 4 4Z" className="fill-background" />
            </svg>
          </span>
          {board ? (
            <span className="flex h-[26px] min-w-0 items-center gap-1.5 rounded-md bg-[#F1F1EF] px-2 dark:bg-white/[0.06]">
              <span aria-hidden className={cn("size-3 shrink-0 rounded-[4px]", boardDotClass(index))} />
              <span className="truncate text-[13px] leading-4 text-[#5F5E5B] dark:text-[#B4B4B4]">{board.name}</span>
            </span>
          ) : null}
          <span className="flex-1" />
          <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#E3E2E0] dark:bg-white/[0.1]">
            <svg viewBox="0 0 12 12" className="size-3.5">
              <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </button>
      <CreatePostModal
        open={open}
        onOpenChange={setOpen}
        workspaceSlug={data.subdomain}
        boardSlug={board?.slug ?? data.subdomain}
      />
    </>
  );
}

/** "1,076 ideas" and the sort, above the list. */
export function IdeaListHeader({
  total,
  basePath,
  keepParams,
  leading,
}: {
  total: number;
  basePath: string;
  keepParams: string[];
  /** Before the count, such as the board switcher on small screens. */
  leading?: React.ReactNode;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [open, setOpen] = React.useState(false);
  const raw = String(search.get("order") || "likes").toLowerCase();
  const current: Order = raw === "oldest" ? "oldest" : raw === "newest" ? "newest" : "likes";
  const label = SORTS.find((sort) => sort.value === current)?.label ?? "Top";

  const go = (order: Order) => {
    const params = new URLSearchParams();
    keepParams.forEach((key) => {
      const value = search.get(key);
      if (value) params.set(key, value);
    });
    if (order !== "likes") params.set("order", order);
    const query = params.toString();
    setOpen(false);
    router.push(`${basePath}${query ? `?${query}` : ""}`);
  };

  return (
    <div className={cn("flex items-center gap-3 pt-7 pb-1.5", notion.font)}>
      {leading}
      <span className={cn("flex-1 text-[13px] leading-4 tabular-nums", notion.faint)}>
        {total.toLocaleString("en-US")} {total === 1 ? "idea" : "ideas"}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Sort: ${label}`}
            className={cn(
              "-mr-1.5 flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[13px] leading-4 text-[#5F5E5B] transition-colors dark:text-[#B4B4B4]",
              "focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#37352F]/[0.06] dark:data-[state=open]:bg-white/[0.055]",
              notion.hover,
            )}
          >
            {label}
            <svg aria-hidden viewBox="0 0 10 10" className="size-2.5">
              <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" list className="w-fit min-w-36">
          <PopoverList>
            {SORTS.map((sort) => (
              <PopoverListItem
                key={sort.value}
                role="menuitemradio"
                aria-checked={sort.value === current}
                onClick={() => go(sort.value)}
              >
                <span className="flex-1 text-sm">{sort.label}</span>
                {sort.value === current ? <CheckIcon className="size-3.5 opacity-70" /> : null}
              </PopoverListItem>
            ))}
          </PopoverList>
        </PopoverContent>
      </Popover>
    </div>
  );
}
