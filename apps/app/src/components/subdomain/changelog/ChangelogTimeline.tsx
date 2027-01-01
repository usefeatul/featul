"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import StatusIcon from "@/components/requests/StatusIcon";
import { longDate, notion } from "@/components/requests/page/notion";
import { canPeek, useRequestPeek } from "@/hooks/useRequestPeek";
import { client } from "@featul/api/client";
import { changelogEntryHref, shippedSummary, toPortalEntry, type PortalChangelogEntry } from "@/lib/changelog/portal";
import { extractTextFromTiptap, type TiptapContent } from "@/types/changelog";
import { ChangelogEntryPeek } from "./EntryPeek";
import { LoadMore } from "@/components/global/LoadMore";
import { EntryAuthor, EntryTag } from "./EntryPage";
import { PortalFlagChips } from "../portal/flags";

function Entry({
  entry,
  peeked,
  onOpen,
}: {
  entry: PortalChangelogEntry;
  peeked: boolean;
  onOpen: (slug: string) => void;
}) {
  const href = changelogEntryHref(entry.slug);
  const preview = entry.summary || extractTextFromTiptap(entry.content as TiptapContent | null);
  const shipped = shippedSummary(entry.relatedPosts);
  const open = (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0 || !canPeek()) return;
    event.preventDefault();
    onOpen(entry.slug);
  };

  return (
    <article data-peeked={peeked || undefined} className="group/entry flex flex-col gap-3 sm:flex-row sm:gap-0">
      {/* The date gutter: a dashed line that runs down the whole list, with a mark at each update. */}
      <div className="changelog-gutter relative flex shrink-0 flex-wrap items-center gap-2 sm:w-60 sm:flex-col sm:flex-nowrap sm:items-start sm:pr-6 sm:border-l sm:border-dashed sm:border-[#DCDBD8] sm:pl-5 sm:dark:border-white/15">
        <span
          aria-hidden
          className={cn(
            "absolute -left-1 top-[5px] hidden size-[7px] rounded-[2px] sm:block",
            peeked ? "bg-[#2383E2] ring-[3px] ring-[#2383E2]/20" : "bg-[#37352F] dark:bg-[#D4D4D4]",
          )}
        />
        {entry.publishedAt ? (
          <time dateTime={entry.publishedAt} className={cn("whitespace-nowrap text-sm font-medium leading-[18px]", peeked ? "text-[#2383E2]" : notion.text)}>
            {longDate.format(new Date(entry.publishedAt))}
          </time>
        ) : null}
        {entry.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {entry.tags.slice(0, 3).map((tag) => (
              <EntryTag key={tag.id} tag={tag} />
            ))}
          </span>
        ) : null}
        {/* Pinned and Featured sit under the date and type, each naming itself on hover. */}
        <PortalFlagChips flags={entry} />
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-3.5 pb-10 sm:pb-14">
        <Link
          href={href}
          onClick={open}
          aria-label={entry.title}
          className="absolute inset-0 z-10 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        />
        {entry.coverImage ? (
          <div className="peek-fold overflow-hidden rounded-[10px] border border-[#E9E9E7] bg-[#F1F1EF] dark:border-white/[0.09] dark:bg-white/[0.04]">
            <img
              src={entry.coverImage}
              alt=""
              loading="lazy"
              className="aspect-[2/1] w-full object-cover transition-opacity group-hover/entry:opacity-95"
            />
          </div>
        ) : null}
        <h2
          className={cn(
            "m-0 text-[22px] font-bold leading-7 tracking-[-0.015em] sm:text-[26px] sm:leading-8",
            entry.coverImage && "sm:pt-2",
            notion.text,
          )}
        >
          {entry.title}
        </h2>
        {preview ? <p className={cn("m-0 line-clamp-3 text-base leading-[26px]", notion.text)}>{preview}</p> : null}
        <div className={cn("flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-2 pt-1 text-sm leading-[18px]", notion.text)}>
          <EntryAuthor author={entry.authors[0] ?? entry.author} size="md" />
          {shipped ? (
            <>
              <span aria-hidden className={notion.placeholder}>
                ·
              </span>
              <span className={cn("inline-flex items-center gap-1.5", notion.label)}>
                <StatusIcon status="completed" className="size-3.5 shrink-0" />
                Ships {shipped.votes ? `${shipped.ideas} · ${shipped.votes}` : shipped.ideas}
              </span>
            </>
          ) : null}
          <span className="ml-auto inline-flex items-center gap-1 font-medium max-sm:hidden">
            Read update
            <svg aria-hidden viewBox="0 0 12 12" className="size-3 transition-transform group-hover/entry:translate-x-0.5">
              <path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
}

/** Updates down a dashed timeline, each opening in the side peek where there is room for it. */
export function ChangelogTimeline({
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

  const index = peekSlug ? entries.findIndex((entry) => entry.slug === peekSlug) : -1;

  return (
    <>
      <div className="flex flex-col">
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} peeked={entry.slug === peekSlug} onOpen={openPeek} />
        ))}
      </div>
      <LoadMore hasMore={hasMore} onLoad={onLoad} loading={loading} failed={failed} onRetry={retry} label="Loading older updates" />
      <ChangelogEntryPeek
        slug={peekSlug}
        entry={index >= 0 ? entries[index] : undefined}
        prevSlug={index > 0 ? entries[index - 1]?.slug : undefined}
        nextSlug={index >= 0 ? entries[index + 1]?.slug : undefined}
        position={index >= 0 ? `${(offset + index + 1).toLocaleString("en-US")} of ${totalCount.toLocaleString("en-US")}` : undefined}
        onOpen={openPeek}
        onClose={closePeek}
      />
    </>
  );
}
