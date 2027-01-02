"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { CaretDownIcon } from "@/components/global/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { helpCollectionHref, helpCoverTint, helpIconColor } from "./content";

export type HelpGalleryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  articleCount: number;
  /** Already formatted, like "Dec 30"; null when nothing is dated. */
  updated: string | null;
};

/** Two full rows of three before the rest fold away. */
const FIRST = 6;

/**
 * The home's collections as a Notion gallery (Paper "Portal · Help center home", option 3): a
 * short tinted cover, the icon on a white tile over its edge, the name, two lines of description
 * and "N articles · Updated Dec 30". Six show at first; the rest open under "Show N more".
 */
export function HelpGallery({ items, articleTotal }: { items: HelpGalleryItem[]; articleTotal: number }) {
  const [open, setOpen] = React.useState(false);
  const hidden = items.length - FIRST;
  const shown = open || hidden <= 0 ? items : items.slice(0, FIRST);
  return (
    <section aria-labelledby="help-collections" className="@container mt-10 max-md:hidden">
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h2 id="help-collections" className={cn("m-0 text-[15px] font-semibold leading-5", notion.text)}>
          Collections
        </h2>
        <p className={cn("m-0 text-[13px] tabular-nums leading-[18px]", notion.faint)}>
          {items.length} {items.length === 1 ? "collection" : "collections"} · {articleTotal}{" "}
          {articleTotal === 1 ? "article" : "articles"}
        </p>
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 @[19rem]:grid-cols-2 @[36rem]:grid-cols-3">
        {shown.map((c) => (
          <li key={c.id} className="flex min-w-0">
            <GalleryCard item={c} />
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "-ml-1.5 mt-2.5 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-1.5 text-[13px] leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            notion.faint,
            notion.hover,
          )}
        >
          <CaretDownIcon aria-hidden className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          {open ? "Show fewer collections" : `Show ${hidden} more ${hidden === 1 ? "collection" : "collections"}`}
        </button>
      ) : null}
    </section>
  );
}

function GalleryCard({ item: c }: { item: HelpGalleryItem }) {
  const color = helpIconColor(c.icon);
  const count = `${c.articleCount} ${c.articleCount === 1 ? "article" : "articles"}`;
  return (
    <Link
      href={helpCollectionHref(c.slug)}
      className={cn(
        "flex min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "hover:bg-[#37352F]/[0.025] dark:hover:bg-white/[0.025]",
        notion.divider,
      )}
    >
      <span className={cn("flex h-16 shrink-0 items-end pl-3.5", helpCoverTint[color])}>
        <span className="-mb-3.5 flex size-[34px] items-center justify-center rounded-[9px] bg-white shadow-[0_1px_3px_rgba(15,15,15,0.1)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
          <HelpCollectionIcon icon={c.icon} className={cn("size-4", notionIcon[color])} />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-1 px-3.5 pb-3.5 pt-6">
        <span className={cn("block truncate text-sm font-semibold leading-5", notion.text)}>{c.name}</span>
        {c.description ? (
          <span className={cn("line-clamp-2 text-[13px] leading-[18px]", notion.label)}>{c.description}</span>
        ) : null}
        <span className={cn("mt-auto block pt-1.5 text-xs tabular-nums leading-4", notion.faint)}>
          {c.updated ? `${count} · Updated ${c.updated}` : count}
        </span>
      </span>
    </Link>
  );
}
