"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { loadRequestPeek } from "@/lib/requests.actions";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import type { RoadmapStatus } from "@/lib/roadmap";
import RequestPage from "./RequestPage";
import RequestBar, { BarTip, barButtonClass } from "./RequestBar";
import { ClosePeekIcon, ExpandIcon } from "./icons";
import { notion } from "./notion";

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
}: RequestPeekProps) {
  const searchParams = useSearchParams();
  const listParams = new URLSearchParams(searchParams.toString());
  listParams.delete(REQUEST_PEEK_PARAM);
  const listQuery = listParams.toString();
  const requestHref = (postSlug: string) =>
    `/workspaces/${workspaceSlug}/requests/${postSlug}${listQuery ? `?${listQuery}` : ""}`;
  const backHref = `/workspaces/${workspaceSlug}/requests${listQuery ? `?${listQuery}` : ""}`;

  const { data, isPending, isError } = useQuery({
    queryKey: ["request-peek", workspaceSlug, slug, listQuery],
    queryFn: () => loadRequestPeek({ slug: workspaceSlug, postSlug: slug, query: listQuery }),
    staleTime: 0,
  });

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
  const post = data?.post;

  return (
    <aside
      aria-label="Request"
      className="fixed bottom-0 right-0 z-40 flex h-(--workspace-frame-height) w-[min(620px,calc(100vw-22rem))] flex-col border-l border-[#E9E9E7] bg-background shadow-[-12px_0_32px_rgba(15,15,15,0.06)] dark:border-white/[0.09] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.35)]"
    >
      {post && data ? (
        <RequestPage
          key={post.id}
          size="peek"
          post={post}
          workspaceSlug={workspaceSlug}
          initialComments={data.initialComments}
          initialCollapsedIds={data.initialCollapsedIds}
          initialActivity={data.initialActivity}
          requestHref={requestHref}
          onOpenRequest={onOpen}
          onStatusChange={(status) => onStatusChange?.(post.id, status)}
          renderBar={({ featured, toggleFeatured }) => (
            <RequestBar
              leading={leading}
              prev={prev}
              next={next}
              position={position}
              post={{ id: post.id, slug, title: post.title, updatedAt: post.updatedAt, featured }}
              workspaceSlug={workspaceSlug}
              backHref={backHref}
              onToggleFeatured={toggleFeatured}
            />
          )}
        />
      ) : (
        <>
          <RequestBar leading={leading} prev={prev} next={next} position={position} workspaceSlug={workspaceSlug} backHref={backHref} />
          {isPending ? (
            <PeekSkeleton />
          ) : (
            <div className={cn("flex flex-col items-start gap-2 px-14 pt-16 text-sm", notion.font, notion.label)}>
              <p className={cn("font-medium", notion.text)}>
                {isError ? "This request couldn't load" : "This request isn't here any more"}
              </p>
              <p>It may have been deleted or merged.</p>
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
    <div aria-busy className="flex animate-pulse flex-col px-6 pt-5 sm:px-14">
      <span className="sr-only">Loading request</span>
      <div className={cn(bar, "size-10 rounded-full")} />
      <div className={cn(bar, "mt-5 h-9 w-3/4")} />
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
