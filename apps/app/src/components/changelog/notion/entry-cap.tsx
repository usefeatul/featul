"use client";

import { useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { getPlanLimits } from "@featul/api/shared/plan";
import { cn } from "@featul/ui/lib/utils";
import { LockIcon } from "@/components/global/icons";
import { CountLockTag, LockNote, LockedProperty, starterClass } from "@/components/help/notion/trends";
import { notion } from "@/components/requests/page/notion";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";

/** How many entries the free plan holds, drafts included; `null` if it ever has no cap. */
export const freeEntryLimit = getPlanLimits("free").maxChangelogEntries;
const starterEntryLimit = getPlanLimits("starter").maxChangelogEntries;

export const changelogEntryCountKey = (slug: string) => ["changelog-entry-count", slug] as const;

/** Whether a free workspace has used every changelog entry, as the server counts them. */
export function useChangelogEntryCap(slug: string) {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(slug),
    queryFn: () => fetchWorkspaceBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
    refetchOnMount: false,
  });
  const capped = workspace?.plan === "free" && freeEntryLimit !== null;
  const { data: count } = useQuery({
    queryKey: changelogEntryCountKey(slug),
    queryFn: async () => {
      const res = await client.changelog.entriesListAll.$get({ slug, limit: 1 });
      if (!res.ok) throw new Error("Could not count entries");
      const data = await res.json();
      return data.total;
    },
    enabled: capped,
  });
  // A deleted entry makes room straight away.
  useEffect(() => {
    if (!capped) return;
    const recount = () => void queryClient.invalidateQueries({ queryKey: changelogEntryCountKey(slug) });
    window.addEventListener("changelog:deleted", recount);
    return () => window.removeEventListener("changelog:deleted", recount);
  }, [capped, queryClient, slug]);
  const limit = freeEntryLimit ?? 0;
  return { full: capped && count !== undefined && count >= limit, count: count ?? 0, limit };
}

/** What the lock says on hover: how full the changelog is, and how to make room. */
export function EntryCapCard({ count, limit, note }: { count: number; limit: number; note: ReactNode }) {
  const left = limit - count;
  return (
    <>
      <span className="flex items-baseline gap-1.5">
        <span className={cn("text-[13px] leading-[18px] font-medium tabular-nums", notion.text)}>
          {count} of {limit} entries
        </span>
        <span className={cn("ml-auto text-xs leading-4 tabular-nums", notion.faint)}>
          {left > 0 ? `${left} left` : left === 0 ? "Full" : `${-left} over`}
        </span>
      </span>
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: limit }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-[999px]",
              index < count ? "bg-[#4D7A1B]/60 dark:bg-[#8DBA52]/70" : "bg-[#37352F]/[0.08] dark:bg-white/[0.08]",
            )}
          />
        ))}
      </span>
      <span className={cn("text-xs leading-4", notion.label)}>{note}</span>
      {starterEntryLimit === null ? null : <LockNote>Starter has room for {starterEntryLimit}</LockNote>}
    </>
  );
}

const capLabel = (count: number, limit: number) =>
  `${count} of ${limit} changelog entries used. Starter has room for ${starterEntryLimit ?? "unlimited"}.`;

/** The table's "New entry" row once the free plan's entries are all used: faded, with a lock that opens the plans. */
export function LockedNewEntryRow({
  workspaceSlug,
  count,
  limit,
  className,
  children,
}: {
  workspaceSlug: string;
  count: number;
  limit: number;
  /** The row link's own look. */
  className: string;
  /** The row's icon and label. */
  children: ReactNode;
}) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label={capLabel(count, limit)}
      bare
      wrapperClassName="flex min-w-0 flex-1"
      triggerClassName={className}
      card={<EntryCapCard count={count} limit={limit} note="Drafts count too. Delete an old one to make room." />}
    >
      {children}
      <CountLockTag count={count} limit={limit} />
    </LockedProperty>
  );
}

/** A new entry's bar once the free plan's entries are all used: says so, and opens the plans. */
export function EntryCapTag({ workspaceSlug, count, limit }: { workspaceSlug: string; count: number; limit: number }) {
  return (
    <LockedProperty
      workspaceSlug={workspaceSlug}
      label={`${capLabel(count, limit)} This entry can't be saved until there is room.`}
      align="end"
      bare
      wrapperClassName="inline-flex shrink-0"
      triggerClassName={cn(
        "mx-0.5 inline-flex h-6 shrink-0 cursor-pointer items-center gap-[5px] rounded-[6px] pr-2 pl-[7px] text-xs font-semibold whitespace-nowrap tabular-nums transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring",
        "bg-[#4D7A1B]/10 dark:bg-[#8DBA52]/[0.14]",
        starterClass,
      )}
      card={
        <EntryCapCard
          count={count}
          limit={limit}
          note="This one can't be saved yet. Drafts count too, so delete an old one to make room. What you've written stays here."
        />
      }
    >
      <LockIcon size={11} />
      <span>
        {count}/{limit}
      </span>
      <span className="max-sm:hidden">entries</span>
    </LockedProperty>
  );
}
