"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CheckIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import CreatePostModal from "../CreatePostModal";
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
      {/* A raised pill, one line: a plus, the prompt, and send in the workspace colour. It opens the composer. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "mt-1 flex h-11 w-full cursor-text items-center gap-2.5 rounded-full pr-1.5 pl-4 text-left transition-colors",
          // Light: raised off the page the same way, a white pill on a hairline ring and a soft shadow.
          "bg-white shadow-[0_0_0_1px_rgba(15,15,15,0.07),0_1px_2px_rgba(15,15,15,0.06),0_4px_12px_-4px_rgba(15,15,15,0.08)] hover:bg-[#FBFBFA]",
          "dark:bg-[#242424] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_1px_2px_rgba(0,0,0,0.4)] dark:hover:bg-[#282828]",
          "focus-visible:outline-2 focus-visible:outline-ring",
          notion.font,
        )}
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
          <circle cx="8" cy="8" r="8" className="fill-[#E3E2E0] dark:fill-[#3A3A3A]" />
          <path d="M8 4.5v7M4.5 8h7" strokeWidth="1.6" strokeLinecap="round" className="stroke-[#787774] dark:stroke-[#B4B4B4]" />
        </svg>
        <span className={cn("min-w-0 flex-1 truncate text-[15px] leading-[18px]", notion.faint)}>
          What would make {data.workspaceName} better?
        </span>
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]"
        >
          <svg viewBox="0 0 12 12" className="size-3">
            <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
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
        <PopoverContent align="end" list className="w-fit min-w-0">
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
