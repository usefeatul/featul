"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { BackIcon } from "@/components/global/icons";
import { peekColumn } from "@/components/global/peek/blocks";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import type { PortalChangelogEntry } from "@/lib/changelog/portal";
import { hasPortalHistory } from "@/lib/portal-history";
import { ChangelogEntryPage, EntryBar } from "./EntryPage";

/** An update on a page of its own: the same Notion page as the side peek, centred, with the idea page's bar. */
export default function SubdomainChangelogDetail({ entry }: { entry: PortalChangelogEntry }) {
  const router = useRouter();

  // Back to where they were, scroll included; a fresh changelog when they arrived here first.
  const goBack = (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!hasPortalHistory()) return;
    event.preventDefault();
    router.back();
  };

  return (
    <section className="mb-12 min-w-0">
      <ChangelogEntryPage
        entry={entry}
        bar={
          // One block with the text: the way back and the side peek on its left edge, share and more on its right.
          <div className={cn(peekColumn, "flex min-w-0 items-center gap-0.5")}>
            <BarTip label="Back to changelog">
              <Link
                href="/changelog"
                aria-label="Back to changelog"
                onClick={goBack}
                className={cn(barButtonClass, "-ml-1.5")}
              >
                <BackIcon />
              </Link>
            </BarTip>
            <BarTip label="Open in side peek">
              <Link
                href={`/changelog?peek=${encodeURIComponent(entry.slug)}`}
                aria-label="Open in side peek"
                className={cn(barButtonClass, "max-lg:hidden")}
              >
                <SidePeekIcon />
              </Link>
            </BarTip>
            <div className="min-w-0 flex-1" />
            <EntryBar
              leading={null}
              entry={entry}
              slug={entry.slug}
              className="-mr-1.5 h-9 bg-transparent px-0 sm:px-0"
            />
          </div>
        }
      />
    </section>
  );
}
