"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@featul/auth/client";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import type {
  ChangelogEntryData,
  ChangelogEntryWithTags,
  WorkspaceTag,
} from "@/app/workspaces/[slug]/changelog/data";
import { notion } from "@/components/requests/page/notion";
import { waitForPendingSave } from "@/hooks/useChangelogEntry";
import type { ChangelogDeletedEventDetail } from "@/types/events";
import { ChangelogEditor } from "../ChangelogEditor";
import { EntryPreview } from "./EntryPreview";
import { PeekLeading, type PeekControls } from "./PeekLeading";

/** What the editor starts from, as the server sends it. */
export type PeekEntryData = {
  entry: Pick<ChangelogEntryData, "id" | "title" | "slug" | "content" | "summary" | "coverImage" | "authorId" | "authorIds" | "status" | "tags" | "relatedPostIds" | "scheduledAt" | "publishedAt">;
  availableTags: WorkspaceTag[];
};

type EntryPeekProps = {
  workspaceSlug: string;
  entryId: string;
  item?: ChangelogEntryWithTags;
  tags: WorkspaceTag[];
  /** Loaded with the page, so a refresh shows the entry at once. */
  initialData?: PeekEntryData;
  position?: string;
  prevId?: string;
  nextId?: string;
  onOpen: (entryId: string) => void;
  onClose: () => void;
  onSaved: PeekControls["onSaved"];
};

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(
    el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable),
  );
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(
    document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'),
  );
}

/** An entry opened in a panel on the right, editable, with the list still in view. */
export default function EntryPeek({
  workspaceSlug,
  entryId,
  item,
  tags,
  initialData,
  position,
  prevId,
  nextId,
  onOpen,
  onClose,
  onSaved,
}: EntryPeekProps) {
  // The editor takes these as its starting point, so fetch afresh unless the page just brought them.
  const { data, isError } = useQuery<PeekEntryData>({
    queryKey: ["changelog-entry", workspaceSlug, entryId],
    queryFn: async () => {
      await waitForPendingSave(entryId);
      const response = await client.changelog.entriesGetForEdit.$get({ slug: workspaceSlug, entryId });
      if (!response.ok) throw new Error("Could not load the entry");
      return (await response.json()) as PeekEntryData;
    },
    initialData,
    staleTime: initialData ? Infinity : 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
  const { data: session } = useSession();

  const keys = useRef({ prevId, nextId, onOpen, onClose });
  keys.current = { prevId, nextId, onOpen, onClose };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { prevId, nextId, onOpen, onClose } = keys.current;
      if (event.key === "Escape") onClose();
      else if (event.key === "z" && prevId) onOpen(prevId);
      else if (event.key === "x" && nextId) onOpen(nextId);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Deleted from its row or in bulk while open here.
  useEffect(() => {
    const onDeleted = (event: Event) => {
      const detail = (event as CustomEvent<ChangelogDeletedEventDetail>).detail;
      if (detail.entryId === entryId) keys.current.onClose();
    };
    window.addEventListener("changelog:deleted", onDeleted);
    return () => window.removeEventListener("changelog:deleted", onDeleted);
  }, [entryId]);

  const controls: PeekControls = {
    onClose,
    onPrev: prevId ? () => onOpen(prevId) : undefined,
    onNext: nextId ? () => onOpen(nextId) : undefined,
    position,
    item,
    onSaved,
  };
  const entry = data?.entry;

  return (
    <aside
      aria-label="Changelog entry"
      // No margins: the page spaces its blocks, which would push this panel up over the top bar.
      className="fixed bottom-0 right-0 z-40 m-0 flex h-(--workspace-frame-height) w-[min(620px,calc(100vw-22rem))] flex-col border-l border-[#E9E9E7] bg-background shadow-[-12px_0_32px_rgba(15,15,15,0.06)] max-lg:w-full dark:border-white/[0.09] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.35)]"
    >
      {entry ? (
        <ChangelogEditor
          key={entry.id}
          workspaceSlug={workspaceSlug}
          mode="edit"
          entryId={entry.id}
          initialData={{
            title: entry.title,
            content: entry.content,
            summary: entry.summary,
            coverImage: entry.coverImage,
            tags: entry.tags,
            relatedPostIds: entry.relatedPostIds,
            status: entry.status,
            scheduledAt: entry.scheduledAt,
            publishedAt: entry.publishedAt,
            slug: entry.slug,
          }}
          availableTags={data.availableTags}
          // Entries saved before co-authors credit only their creator.
          initialAuthorIds={entry.authorIds?.length ? entry.authorIds : [entry.authorId ?? session?.user?.id ?? ""]}
          peek={controls}
        />
      ) : item && !isError ? (
        // The row already knows nearly everything, so it stands in while the entry loads.
        <EntryPreview key={item.id} workspaceSlug={workspaceSlug} item={item} tags={tags} controls={controls} />
      ) : (
        <>
          <div className="flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4">
            <PeekLeading {...controls} />
          </div>
          {isError ? (
            <div className={cn("flex flex-col items-start gap-2 px-14 pt-16 text-sm", notion.font, notion.label)}>
              <p className={cn("font-medium", notion.text)}>This entry couldn&apos;t load</p>
              <p>It may have been deleted, or you may not be able to edit the changelog.</p>
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}
