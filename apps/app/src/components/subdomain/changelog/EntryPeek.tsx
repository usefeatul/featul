"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import PeekDoor from "@/components/global/PeekDoor";
import { peekColumn } from "@/components/global/peek/blocks";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, ExpandIcon } from "@/components/requests/page/icons";
import { notion, peekBodyClass } from "@/components/requests/page/notion";
import { changelogEntryHref, toPortalEntry, type PortalChangelogEntry } from "@/lib/changelog/portal";
import { usePortalData } from "../PortalDataProvider";
import { barTextClass } from "../portal/PageBar";
import { ChangelogEntryPage, EntryBar } from "./EntryPage";

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable));
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'));
}

function Peek({
  slug,
  entry,
  prevSlug,
  nextSlug,
  position,
  onOpen,
  onClose,
}: {
  slug: string;
  /** The list's copy, which already holds the whole entry. */
  entry?: PortalChangelogEntry;
  prevSlug?: string;
  nextSlug?: string;
  position?: string;
  onOpen: (slug: string) => void;
  onClose: () => void;
}) {
  const { subdomain } = usePortalData();
  // Opened from a link to an entry on another page of the list, it loads on its own.
  const { data, isPending, isError } = useQuery({
    queryKey: ["portal-changelog-entry", subdomain, slug],
    queryFn: async () => {
      const res = await client.changelog.entriesGet.$get({ slug: subdomain, entrySlug: slug });
      if (!res.ok) throw new Error("Couldn't load the update");
      const { entry } = (await res.json()) as { entry: Record<string, unknown> | null };
      return entry ? toPortalEntry(entry) : null;
    },
    enabled: !entry,
    staleTime: 60_000,
  });
  const shown = entry ?? data ?? null;

  const keys = React.useRef({ prevSlug, nextSlug, onOpen, onClose });
  keys.current = { prevSlug, nextSlug, onOpen, onClose };
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { prevSlug, nextSlug, onOpen, onClose } = keys.current;
      if (event.key === "Escape") onClose();
      else if (event.key === "z" && prevSlug) onOpen(prevSlug);
      else if (event.key === "x" && nextSlug) onOpen(nextSlug);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const leading = (
    <>
      <BarTip label="Close" shortcut="Esc">
        <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
          <ClosePeekIcon />
        </button>
      </BarTip>
      <Link href={changelogEntryHref(slug)} className={cn(barTextClass, "ml-0.5")}>
        <ExpandIcon />
        Open as page
      </Link>
    </>
  );
  const bar = (
    <EntryBar
      leading={leading}
      prev={{ onClick: prevSlug ? () => onOpen(prevSlug) : undefined }}
      next={{ onClick: nextSlug ? () => onOpen(nextSlug) : undefined }}
      position={position}
      entry={shown ?? undefined}
      slug={slug}
    />
  );

  return (
    <aside aria-label="Update" className={peekBodyClass}>
      {shown ? (
        <ChangelogEntryPage key={shown.id} contained entry={shown} bar={bar} />
      ) : (
        <>
          {bar}
          {isPending ? (
            <PeekSkeleton />
          ) : (
            <div className={cn("flex flex-col items-start gap-2 px-14 pt-16 text-sm", notion.font, notion.label)}>
              <p className={cn("m-0 font-medium", notion.text)}>{isError ? "This update couldn't load" : "This update isn't here any more"}</p>
              <p className="m-0">It may have been unpublished.</p>
            </div>
          )}
        </>
      )}
    </aside>
  );
}

function PeekSkeleton() {
  const bar = "rounded-[4px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]";
  return (
    <div aria-busy className={cn(peekColumn, "flex animate-pulse flex-col pt-3")}>
      <span className="sr-only">Loading update</span>
      <div className={cn(bar, "mt-3.5 h-9 w-3/4")} />
      <div className="mt-6 flex flex-col gap-4">
        {[20, 36, 28].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <div className={cn(bar, "h-4 w-28 sm:w-36")} />
            <div className={cn(bar, "h-4")} style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
      <div className={cn(bar, "mt-8 aspect-[2/1] w-full")} />
    </div>
  );
}

/**
 * An update opened in a panel on the right, as in the workspace. Where there is room the
 * changelog makes way for it (the shell's frame); below that it lies over the list.
 */
export function ChangelogEntryPeek(props: Omit<React.ComponentProps<typeof Peek>, "slug"> & { slug: string | null }) {
  const { slug, ...rest } = props;
  return <PeekDoor>{slug ? <Peek slug={slug} {...rest} /> : null}</PeekDoor>;
}
