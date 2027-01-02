"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { PinIcon } from "@/components/global/icons";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { PeekTip } from "@/components/requests/page/PeekTip";
import { notion, rowButtonClass } from "@/components/requests/page/notion";
import { canPeek, useRequestPeek } from "@/hooks/useRequestPeek";
import { client } from "@featul/api/client";
import { changelogEntryHref, shippedSummary, toPortalEntry, type PortalChangelogEntry } from "@/lib/changelog/portal";
import { extractTextFromTiptap, type TiptapContent } from "@/types/changelog";
import { ChangelogEntryPeek } from "./EntryPeek";
import { LoadMore } from "@/components/global/LoadMore";
import { EntryAuthor, EntryTag } from "./EntryPage";
import { PortalFlagChips } from "../portal/flags";

/** Dates in UTC, so the server and the browser agree. */
const monthHeading = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayOfMonth = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

type OpenEntry = (slug: string) => void;

function peekOnClick(entry: PortalChangelogEntry, onOpen: OpenEntry) {
  return (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0 || !canPeek()) return;
    event.preventDefault();
    onOpen(entry.slug);
  };
}

/** The OPEN chip an update shows when pointed at, as on the ideas list: it opens the side peek. */
function OpenChip({ entry, onOpen }: { entry: PortalChangelogEntry; onOpen: OpenEntry }) {
  return (
    <PeekTip>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          onOpen(entry.slug);
        }}
        className={cn(rowButtonClass, "max-lg:hidden! group-hover/entry:flex", notion.label)}
      >
        <SidePeekIcon className="size-[11px]" />
        Open
      </button>
    </PeekTip>
  );
}

function previewOf(entry: PortalChangelogEntry) {
  return entry.summary || extractTextFromTiptap(entry.content as TiptapContent | null);
}

/** Who wrote it and the ideas it shipped, on one line. */
function Byline({ entry, className }: { entry: PortalChangelogEntry; className?: string }) {
  const shipped = shippedSummary(entry.relatedPosts);
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm leading-[18px]", className)}>
      <EntryAuthor author={entry.authors[0] ?? entry.author} />
      {shipped ? (
        <>
          <span aria-hidden>·</span>
          <span>Ships {shipped.votes ? `${shipped.ideas} · ${shipped.votes}` : shipped.ideas}</span>
        </>
      ) : null}
    </div>
  );
}

/**
 * A pinned update (Paper "Portal · Changelog page feed · pinned", option C): a blue card under a
 * "Pinned update" folder tab, with the cover beside the words where there is room.
 */
function PinnedEntry({ entry, peeked, onOpen }: { entry: PortalChangelogEntry; peeked: boolean; onOpen: OpenEntry }) {
  const open = peekOnClick(entry, onOpen);
  const preview = previewOf(entry);
  const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";
  return (
    <article className="group/entry flex flex-col">
      <div
        className={cn(
          "inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-sm font-semibold leading-5 text-[#2B6A8E] dark:text-[#9CC9E6]",
          tint,
        )}
      >
        <PinIcon aria-hidden className="size-3.5 shrink-0 fill-current" />
        Pinned update
      </div>
      <div
        className={cn(
          "relative flex flex-col gap-5 rounded-b-[10px] rounded-tr-[10px] p-4 @2xl/feed:flex-row @2xl/feed:gap-8 @2xl/feed:p-6",
          tint,
          peeked && "outline-2 -outline-offset-2 outline-[#2383E2]/60",
        )}
      >
        <Link
          href={changelogEntryHref(entry.slug)}
          onClick={open}
          aria-label={entry.title}
          className="absolute inset-0 z-10 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        />
        {entry.coverImage ? (
          <div className="shrink-0 overflow-hidden rounded-md bg-black/5 @2xl/feed:w-[42%] dark:bg-white/5">
            <img
              src={entry.coverImage}
              alt=""
              className="aspect-[16/9] size-full object-cover transition-opacity group-hover/entry:opacity-95"
            />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm leading-[18px] text-[#5E7F92] dark:text-[#8FB3C9]">
            {entry.publishedAt ? <time dateTime={entry.publishedAt}>{fullDate.format(new Date(entry.publishedAt))}</time> : null}
            {entry.tags.slice(0, 2).map((tag) => (
              <EntryTag key={tag.id} tag={tag} />
            ))}
            <PortalFlagChips flags={{ isFeatured: entry.isFeatured }} size="page" />
            <OpenChip entry={entry} onOpen={onOpen} />
          </div>
          <h2 className="m-0 text-[26px] font-bold leading-[32px] tracking-[-0.02em] text-[#1E3A4C] @2xl/feed:text-[30px] @2xl/feed:leading-9 dark:text-[#E6F1F8]">
            {entry.title}
          </h2>
          {preview ? (
            <p className="m-0 line-clamp-3 text-base leading-[26px] text-[#2F4A5A] dark:text-[#B9D3E3]">{preview}</p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5">
            <Byline entry={entry} className="text-[#5E7F92] dark:text-[#8FB3C9]" />
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#337EA9] px-3.5 text-sm font-semibold text-white transition-colors group-hover/entry:bg-[#2B6A8E]">
              Read update
              <svg aria-hidden viewBox="0 0 12 12" className="size-3 transition-transform group-hover/entry:translate-x-0.5">
                <path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

/** An update under its month: date and type, title, a few lines, then the cover beside it where there is room. */
function Entry({ entry, peeked, onOpen }: { entry: PortalChangelogEntry; peeked: boolean; onOpen: OpenEntry }) {
  const open = peekOnClick(entry, onOpen);
  const preview = previewOf(entry);
  return (
    <article className={cn("group/entry relative flex gap-10 border-b py-6", notion.divider)}>
      <Link
        href={changelogEntryHref(entry.slug)}
        onClick={open}
        aria-label={entry.title}
        className="absolute inset-0 z-10 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className={cn("flex flex-wrap items-center gap-2 text-sm leading-[18px]", notion.label)}>
          {entry.publishedAt ? <time dateTime={entry.publishedAt}>{dayOfMonth.format(new Date(entry.publishedAt))}</time> : null}
          {entry.tags.slice(0, 2).map((tag) => (
            <EntryTag key={tag.id} tag={tag} />
          ))}
          <PortalFlagChips flags={{ isFeatured: entry.isFeatured }} size="page" />
          <OpenChip entry={entry} onOpen={onOpen} />
        </div>
        <h3
          className={cn(
            "m-0 text-[22px] font-semibold leading-[30px] tracking-[-0.01em] decoration-1 underline-offset-4 group-hover/entry:underline",
            peeked ? "text-[#2383E2]" : notion.text,
          )}
        >
          {entry.title}
        </h3>
        {preview ? <p className={cn("m-0 line-clamp-3 text-base leading-[26px]", notion.text)}>{preview}</p> : null}
        <Byline entry={entry} className={cn("pt-1", notion.label)} />
      </div>
      {entry.coverImage ? (
        <div className="hidden w-[280px] shrink-0 self-start overflow-hidden rounded-md border border-[#E9E9E7] bg-[#F1F1EF] @2xl/feed:block dark:border-white/[0.09] dark:bg-white/[0.04]">
          <img
            src={entry.coverImage}
            alt=""
            loading="lazy"
            className="aspect-[5/3] w-full object-cover transition-opacity group-hover/entry:opacity-95"
          />
        </div>
      ) : null}
    </article>
  );
}

/** Updates under month headings, with pinned ones first in their own card. */
function groupByMonth(entries: PortalChangelogEntry[]) {
  const groups: Array<{ key: string; label: string; entries: PortalChangelogEntry[] }> = [];
  for (const entry of entries) {
    const label = entry.publishedAt ? monthHeading.format(new Date(entry.publishedAt)) : "Earlier";
    const last = groups.at(-1);
    if (last && last.label === label) last.entries.push(entry);
    else groups.push({ key: `${label}-${groups.length}`, label, entries: [entry] });
  }
  return groups;
}

/** The public changelog as one Notion page: pinned updates first, then every update under its month. */
export function ChangelogFeed({
  slug,
  entries: firstPage,
  totalCount,
  offset,
  pageSize,
}: {
  slug: string;
  entries: PortalChangelogEntry[];
  totalCount: number;
  offset: number;
  pageSize: number;
}) {
  const { peekSlug, openPeek, closePeek } = useRequestPeek();
  // Older entries load as the end of the list comes into view.
  const [more, setMore] = React.useState<PortalChangelogEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [ended, setEnded] = React.useState(false);
  const loadingRef = React.useRef(false);
  React.useEffect(() => {
    setMore([]);
    setFailed(false);
    setEnded(false);
  }, [firstPage]);

  const entries = React.useMemo(() => {
    const seen = new Set(firstPage.map((e) => e.id));
    return [...firstPage, ...more.filter((e) => !seen.has(e.id))];
  }, [firstPage, more]);
  const hasMore = !ended && offset + entries.length < totalCount;
  const pinned = React.useMemo(() => entries.filter((entry) => entry.isPinned), [entries]);
  const months = React.useMemo(() => groupByMonth(entries.filter((entry) => !entry.isPinned)), [entries]);

  const load = React.useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const res = await client.changelog.entriesList.$get({ slug, limit: pageSize, offset: offset + entries.length });
      const d = (await res.json()) as { entries?: Array<Record<string, unknown>> };
      const next = (d.entries || []).map(toPortalEntry);
      setMore((current) => [...current, ...next]);
      if (next.length === 0) setEnded(true);
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [entries.length, hasMore, offset, pageSize, slug]);
  const onLoad = React.useCallback(() => void load(), [load]);
  const retry = React.useCallback(() => {
    setFailed(false);
    void load();
  }, [load]);

  // The peek steps through updates in the order they show: pinned, then by month.
  const ordered = React.useMemo(() => [...pinned, ...months.flatMap((group) => group.entries)], [pinned, months]);
  const index = peekSlug ? ordered.findIndex((entry) => entry.slug === peekSlug) : -1;

  return (
    <>
      <div className={cn("@container/feed flex flex-col", notion.font)}>
        {pinned.length > 0 ? (
          <div className="flex flex-col gap-5">
            {pinned.map((entry) => (
              <PinnedEntry key={entry.id} entry={entry} peeked={entry.slug === peekSlug} onOpen={openPeek} />
            ))}
          </div>
        ) : null}
        {months.map((group, groupIndex) => (
          <section key={group.key} aria-label={group.label}>
            <h2
              className={cn(
                "m-0 border-b pb-2.5 text-2xl font-bold leading-8 tracking-[-0.01em]",
                groupIndex === 0 && pinned.length === 0 ? "pt-0" : "pt-11",
                notion.divider,
                notion.text,
              )}
            >
              {group.label}
            </h2>
            {group.entries.map((entry) => (
              <Entry key={entry.id} entry={entry} peeked={entry.slug === peekSlug} onOpen={openPeek} />
            ))}
          </section>
        ))}
      </div>
      <LoadMore hasMore={hasMore} onLoad={onLoad} loading={loading} failed={failed} onRetry={retry} label="Loading older updates" />
      <ChangelogEntryPeek
        slug={peekSlug}
        entry={index >= 0 ? ordered[index] : undefined}
        prevSlug={index > 0 ? ordered[index - 1]?.slug : undefined}
        nextSlug={index >= 0 ? ordered[index + 1]?.slug : undefined}
        position={index >= 0 ? `${(offset + index + 1).toLocaleString("en-US")} of ${totalCount.toLocaleString("en-US")}` : undefined}
        onOpen={openPeek}
        onClose={closePeek}
      />
    </>
  );
}
