"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import type { PortalChangelogEntry } from "@/lib/changelog/portal";
import { barTextClass } from "../portal/PageBar";
import { ChangelogEntryPage, EntryBar } from "./EntryPage";

/** An update on a page of its own: the same Notion page as the side peek, centred. */
export default function SubdomainChangelogDetail({ entry }: { entry: PortalChangelogEntry }) {
  const crumb = cn("truncate rounded-[4px] px-1 py-0.5 transition-colors", notion.hover);

  const leading = (
    <nav aria-label="Breadcrumb" className={cn("flex min-w-0 flex-1 items-center gap-0.5 text-sm leading-[18px]", notion.label)}>
      <Link href="/changelog" className={cn(crumb, "shrink-0")}>
        Changelog
      </Link>
      <span aria-hidden className={cn("max-sm:hidden", notion.placeholder)}>
        /
      </span>
      <span aria-current="page" className={cn("min-w-0 truncate px-1 max-sm:hidden", notion.text)}>
        {entry.title}
      </span>
    </nav>
  );

  return (
    <section className="mb-12 min-w-0">
      <ChangelogEntryPage
        entry={entry}
        bar={
          <div className="flex min-w-0 items-center gap-1">
            {leading}
            <Link href={`/changelog?peek=${encodeURIComponent(entry.slug)}`} className={cn(barTextClass, "max-lg:hidden")}>
              <SidePeekIcon />
              Open in side peek
            </Link>
            <EntryBar leading={null} entry={entry} slug={entry.slug} className="h-9 bg-transparent px-0 sm:px-0" />
          </div>
        }
      />
    </section>
  );
}
