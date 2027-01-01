"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import {
  REQUEST_PAGE_FRESH_MS,
  cachedRequestPage,
  markRequestPageStale,
  requestPageKey,
  prefetchRequestPage,
  requestPageQuery,
  requestPreviewFromItem,
  type RequestPageData,
} from "@/lib/request/page-cache";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import type { RoadmapStatus } from "@/lib/roadmap";
import type { RequestItemData, RequestPatch } from "@/types/request";
import RequestPage from "./RequestPage";
import { peekColumn } from "@/components/global/peek/blocks";
import RequestBar, { BarTip, barButtonClass } from "./RequestBar";
import { ClosePeekIcon, ExpandIcon } from "./icons";
import { PeekState } from "@/components/global/peek/PeekState";
import { peekBodyClass } from "./notion";

type RequestPeekProps = {
  workspaceSlug: string;
  slug: string;
  prevSlug?: string;
  nextSlug?: string;
  /** "1 of 3 in Progress" */
  position?: string;
  onOpen: (slug: string) => void;
  onClose: () => void;
  onStatusChange?: (postId: string, status: RoadmapStatus) => void;
  onVoteChange?: (postId: string, upvotes: number, hasVoted: boolean) => void;
  /** Flags, title, board, tags or visibility changed in the peek: the list row shows it at once. */
  onPatch?: (postId: string, patch: RequestPatch) => void;
  /** Loaded with the list when the page opened on `?peek=`, so a refresh shows it at once. */
  initialPeek?: { slug: string; data: RequestPageData };
  /** The list row, shown as the page until the full data arrives. */
  item?: RequestItemData;
  /** The page the peek is over, to return to once its request is gone. */
  listPath?: "requests" | "roadmap";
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

/** A request opened in a panel on the right, with the list still in view. */
export default function RequestPeek({
  workspaceSlug,
  slug,
  prevSlug,
  nextSlug,
  position,
  onOpen,
  onClose,
  onStatusChange,
  onVoteChange,
  onPatch,
  initialPeek,
  item,
  listPath = "requests",
}: RequestPeekProps) {
  const searchParams = useSearchParams();
  const listParams = new URLSearchParams(searchParams.toString());
  listParams.delete(REQUEST_PEEK_PARAM);
  const listQuery = listParams.toString();
  const requestHref = (postSlug: string) =>
    `/workspaces/${workspaceSlug}/requests/${postSlug}${listQuery ? `?${listQuery}` : ""}`;
  const backHref = `/workspaces/${workspaceSlug}/${listPath}${listQuery ? `?${listQuery}` : ""}`;

  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    ...requestPageQuery(workspaceSlug, slug, listQuery),
    staleTime: REQUEST_PAGE_FRESH_MS,
    initialData: initialPeek?.slug === slug ? initialPeek.data : undefined,
    // Data held under other filters (or from the full page) shows while this loads.
    placeholderData: () => cachedRequestPage(queryClient, workspaceSlug, slug),
  });

  // Leaving a request marks it stale, so opening it again shows it at once and refreshes it.
  useEffect(() => () => markRequestPageStale(queryClient, workspaceSlug, slug), [queryClient, workspaceSlug, slug]);

  // Warm the neighbours once this one is in, so stepping with Z and X is instant.
  const loaded = Boolean(data);
  useEffect(() => {
    if (!loaded) return;
    for (const neighbour of [nextSlug, prevSlug]) {
      if (neighbour) void prefetchRequestPage(queryClient, workspaceSlug, neighbour, listQuery);
    }
  }, [loaded, nextSlug, prevSlug, queryClient, workspaceSlug, listQuery]);

  const keys = useRef({ prevSlug, nextSlug, onOpen, onClose });
  keys.current = { prevSlug, nextSlug, onOpen, onClose };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { prevSlug, nextSlug, onOpen, onClose } = keys.current;
      if (event.key === "Escape") onClose();
      else if (event.key === "z" && prevSlug) onOpen(prevSlug);
      else if (event.key === "x" && nextSlug) onOpen(nextSlug);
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
      <BarTip label="Open as full page">
        <Link href={requestHref(slug)} aria-label="Open as full page" className={barButtonClass}>
          <ExpandIcon />
        </Link>
      </BarTip>
    </>
  );
  const prev = { onClick: prevSlug ? () => onOpen(prevSlug) : undefined };
  const next = { onClick: nextSlug ? () => onOpen(nextSlug) : undefined };
  // Until the full data lands, the row's own fields stand in, so there's never a skeleton.
  const preview = isPending && item?.slug === slug ? requestPreviewFromItem(item) : null;
  const post = data?.post ?? preview;

  return (
    <aside
      aria-label="Request"
      className={peekBodyClass}
    >
      {post ? (
        <RequestPage
          // The full data mounts fresh, so nothing the preview lacked (featured, voters) sticks.
          key={data ? post.id : `${post.id}:preview`}
            post={post}
          workspaceSlug={workspaceSlug}
          initialComments={data?.initialComments}
          initialCollapsedIds={data?.initialCollapsedIds}
          initialActivity={data?.initialActivity}
          requestHref={requestHref}
          onOpenRequest={onOpen}
          onStatusChange={(status) => onStatusChange?.(post.id, status)}
          onVoteChange={(upvotes, hasVoted) => {
            // Reopening or expanding the request starts from the new count.
            queryClient.setQueriesData<RequestPageData | null>(
              { queryKey: requestPageKey(workspaceSlug, slug).slice(0, 3) },
              (held) => held && { ...held, post: { ...held.post, upvotes, hasVoted } },
            );
            onVoteChange?.(post.id, upvotes, hasVoted);
          }}
          onPatch={(patch) => {
            // Reopening the request shows the change too.
            queryClient.setQueriesData<RequestPageData | null>(
              { queryKey: requestPageKey(workspaceSlug, slug).slice(0, 3) },
              (held) => held && { ...held, post: { ...held.post, ...patch } },
            );
            onPatch?.(post.id, patch);
          }}
          renderBar={({ featured, toggleFeatured, showComments }) => (
            <RequestBar
              leading={leading}
              prev={prev}
              next={next}
              position={position}
              post={{ id: post.id, slug, title: post.title, updatedAt: post.updatedAt, featured }}
              workspaceSlug={workspaceSlug}
              backHref={backHref}
              onToggleFeatured={toggleFeatured}
              onShowComments={showComments}
            />
          )}
        />
      ) : (
        <>
          <RequestBar leading={leading} prev={prev} next={next} position={position} workspaceSlug={workspaceSlug} backHref={backHref} />
          {isPending ? (
            <PeekSkeleton />
          ) : (
            <PeekState
              kind="request"
              reason={isError ? "error" : "gone"}
              onRetry={() => void refetch()}
              retrying={isFetching}
              onClose={onClose}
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
      <span className="sr-only">Loading request</span>
      <div className={cn(bar, "mt-3.5 h-9 w-3/4")} />
      <div className="mt-6 flex flex-col gap-4">
        {[40, 16, 28, 36, 24, 32].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <div className={cn(bar, "h-4 w-28 sm:w-36")} />
            <div className={cn(bar, "h-4")} style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
      <div className={cn(bar, "mt-8 h-4 w-full")} />
      <div className={cn(bar, "mt-3 h-4 w-5/6")} />
    </div>
  );
}
