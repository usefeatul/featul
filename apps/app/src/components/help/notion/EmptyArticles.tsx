"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { SparklesIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { CollectionDialog } from "../CollectionDialog";
import { openHelpImport } from "../HelpImport";

/** Three tilted pages, the front one an open book. */
function Pages() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden className="h-20 w-[120px]">
      <rect x="22" y="14" width="44" height="56" rx="7" transform="rotate(-9 44 42)" className="fill-[#F1F1EF] dark:fill-[#232323]" />
      <rect x="54" y="14" width="44" height="56" rx="7" transform="rotate(9 76 42)" className="fill-[#EBEBE9] dark:fill-[#2A2A2A]" />
      <rect x="37" y="8" width="46" height="60" rx="7" className="fill-[#E3E2E0] dark:fill-[#323232]" />
      <path
        d="M45 27c5-2 10-1.500 14 1.500v22c-4-2.500-9-3-14-1.200zM75 27c-5-2-10-1.500-14 1.500v22c4-2.500 9-3 14-1.200z"
        className="fill-[#2383E2] dark:fill-[#4A9BEA]"
      />
    </svg>
  );
}

const action = cn(
  "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[7px] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
);
const quiet = cn(action, "bg-[#37352F]/[0.06] hover:bg-[#37352F]/[0.1] dark:bg-white/[0.07] dark:hover:bg-white/[0.11]", notion.text);

export function EmptyArticles({ workspaceSlug }: { workspaceSlug: string }) {
  const [creating, setCreating] = useState(false);
  return (
    <div data-page-empty className={cn("flex flex-1 flex-col items-center justify-center px-4 py-12 text-center", notion.font)}>
      <Pages />
      <p className={cn("m-0 pt-4 text-base font-semibold", notion.text)}>No help articles yet</p>
      <p className={cn("m-0 max-w-sm pt-1.5 text-sm text-balance", notion.label)}>
        Group answers into collections, then write what people keep asking.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
        <button type="button" onClick={openHelpImport} className={cn(action, "bg-[#2383E2] text-white hover:bg-[#0077D4]")}>
          <SparklesIcon aria-hidden className="size-3.5" />
          Draft from your website
        </button>
        <button type="button" onClick={() => setCreating(true)} className={quiet}>
          New collection
        </button>
        <Link href={`/workspaces/${workspaceSlug}/help/new`} className={quiet}>
          Write an article
        </Link>
      </div>
      <CollectionDialog open={creating} onOpenChange={setCreating} workspaceSlug={workspaceSlug} />
    </div>
  );
}
