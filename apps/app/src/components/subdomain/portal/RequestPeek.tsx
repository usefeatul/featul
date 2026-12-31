"use client";

import React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import PeekDoor from "@/components/global/PeekDoor";
import { peekColumn } from "@/components/global/peek/blocks";
import { PeekState } from "@/components/global/peek/PeekState";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, ExpandIcon } from "@/components/requests/page/icons";
import { peekBodyClass } from "@/components/requests/page/notion";
import { loadPortalMergedSlug, loadPortalRequest } from "@/app/[subdomain]/board/p/[slug]/peek";
import type { RequestItemData } from "@/types/request";
import type { SubdomainRequestDetailData } from "@/types/subdomain";
import { usePortalData } from "../PortalDataProvider";
import { PageBar, barTextClass } from "./PageBar";
import { PortalRequestPage } from "./RequestPage";

/** The row's own fields, shown as the page until the full request arrives. */
function previewFromItem(item: RequestItemData): SubdomainRequestDetailData {
  return {
    id: item.id,
    title: item.title,
    content: item.content,
    image: item.image,
    upvotes: item.upvotes,
    commentCount: item.commentCount,
    roadmapStatus: item.roadmapStatus,
    isPinned: item.isPinned,
    isLocked: item.isLocked,
    isFeatured: item.isFeatured,
    publishedAt: item.publishedAt,
    createdAt: item.createdAt,
    boardName: item.boardName,
    boardSlug: item.boardSlug,
    hasVoted: item.hasVoted,
    role: item.role,
    isOwner: item.isOwner,
    isFeatul: item.isFeatul,
    author: { name: item.authorName ?? null, image: item.authorImage ?? null, email: null },
    publicVoters: item.publicVoters,
  };
}

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable));
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'));
}

export const portalRequestKey = (subdomain: string, slug: string) => ["portal-request", subdomain, slug] as const;

function Peek({
  slug,
  item,
  prevSlug,
  nextSlug,
  position,
  pageHref,
  onOpen,
  onClose,
  onVoteChange,
}: {
  slug: string;
  item?: RequestItemData;
  prevSlug?: string;
  nextSlug?: string;
  position?: string;
  /** Where "Open as page" goes, when the page should know how it was reached. */
  pageHref?: string;
  onOpen: (slug: string) => void;
  onClose: () => void;
  onVoteChange?: (id: string, upvotes: number, hasVoted: boolean) => void;
}) {
  const { subdomain } = usePortalData();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: portalRequestKey(subdomain, slug),
    queryFn: () => loadPortalRequest(subdomain, slug),
    staleTime: 30_000,
  });
  // An idea merged away is archived, so it comes back empty: find where it went.
  const { data: mergedSlug, isLoading: findingMerge } = useQuery({
    queryKey: [...portalRequestKey(subdomain, slug), "merged-into"],
    queryFn: () => loadPortalMergedSlug(subdomain, slug),
    enabled: data === null,
    staleTime: 60_000,
  });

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
      <Link href={pageHref ?? `/board/p/${encodeURIComponent(slug)}`} className={cn(barTextClass, "ml-0.5")}>
        <ExpandIcon />
        Open as page
      </Link>
    </>
  );
  const prev = { onClick: prevSlug ? () => onOpen(prevSlug) : undefined };
  const next = { onClick: nextSlug ? () => onOpen(nextSlug) : undefined };
  const preview = isPending && item?.slug === slug ? previewFromItem(item) : null;
  const post = data?.post ?? preview;

  return (
    <aside aria-label="Idea" className={peekBodyClass}>
      {post ? (
        <PortalRequestPage
          // The full request mounts fresh, so the preview's gaps (comments, tags) don't stick.
          key={data ? post.id : `${post.id}:preview`}
          contained
          post={post}
          workspaceSlug={subdomain}
          initialComments={data?.initialComments}
          initialCollapsedIds={data?.initialCollapsedIds}
          onVoteChange={(upvotes, hasVoted) => {
            // Opening it again starts from the new count.
            queryClient.setQueryData<Awaited<ReturnType<typeof loadPortalRequest>>>(
              portalRequestKey(subdomain, slug),
              (held) => held && { ...held, post: { ...held.post, upvotes, hasVoted } },
            );
            onVoteChange?.(post.id, upvotes, hasVoted);
          }}
          bar={
            <PageBar
              leading={leading}
              prev={prev}
              next={next}
              position={position}
              post={data?.post}
              slug={slug}
              workspaceSlug={subdomain}
            />
          }
        />
      ) : (
        <>
          <PageBar leading={leading} prev={prev} next={next} position={position} slug={slug} workspaceSlug={subdomain} />
          {isPending || findingMerge ? (
            <PeekSkeleton />
          ) : (
            <PeekState
              kind="request"
              name="idea"
              reason={isError ? "error" : "gone"}
              goneText="It was deleted, or merged into another idea."
              onRetry={() => void refetch()}
              retrying={isFetching}
              onClose={onClose}
              onOpenMerged={mergedSlug ? () => onOpen(mergedSlug) : undefined}
            />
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
      <span className="sr-only">Loading idea</span>
      <div className={cn(bar, "mt-3.5 h-9 w-3/4")} />
      <div className="mt-6 flex flex-col gap-4">
        {[40, 16, 28, 36, 24].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <div className={cn(bar, "h-4 w-28 sm:w-36")} />
            <div className={cn(bar, "h-4")} style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * An idea opened in a panel on the right, as in the workspace. Where there is room the portal
 * makes way for it (the shell's frame) and folds what matters least; below that it lies over the list.
 */
export function PortalRequestPeek(props: Omit<React.ComponentProps<typeof Peek>, "slug"> & { slug: string | null }) {
  const { slug, ...rest } = props;
  return (
<PeekDoor>{slug ? <Peek slug={slug} {...rest} /> : null}</PeekDoor>
  );
}
