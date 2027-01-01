"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@featul/ui/components/popover";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { StatusTag } from "@/components/global/peek/blocks";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { previewText } from "@/lib/post/plain";
import type { MergedRequestSummary } from "@/types/request";
import StatusIcon from "../StatusIcon";
import { MergePopover } from "../MergePopover";
import { UnmergeDialog, usePrefetchUnmerge } from "../Unmerge";
import {
  ExpandIcon,
  MergePropIcon,
  PlusPropIcon,
  SidePeekIcon,
  StatusPropIcon,
} from "./icons";
import { notion } from "./notion";

/** Notion's popover: a flat sheet with a hairline ring and a soft drop. */
const sheetClass =
  "rounded-[8px] bg-white shadow-[0_0_0_1px_rgba(15,15,15,0.05),0_3px_6px_rgba(15,15,15,0.1),0_9px_24px_rgba(15,15,15,0.2)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_3px_6px_rgba(0,0,0,0.2),0_9px_24px_rgba(0,0,0,0.4)]";
const rowClass =
  "flex h-[30px] w-full min-w-0 cursor-pointer items-center gap-2 rounded-[5px] px-2.5 text-left outline-none";
const activeClass = "bg-[#37352F]/[0.06] dark:bg-white/[0.055]";
const peekButtonClass = cn(
  "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[5px] [&_svg]:size-3.5",
  notion.hover,
  notion.icon,
);

const OPEN_DELAY = 120;
const CLOSE_DELAY = 180;
const PREVIEW_DELAY = 150;

/**
 * The Merged property on a request that others were merged into: their status
 * icons and a count. Hovering shows the list; resting on a row opens its page
 * under the list, in the same card.
 */
export function MergedProperty({
  postId,
  workspaceSlug,
  sources,
  count,
  canEdit,
  requestHref,
  onOpenRequest,
  valueClass,
}: {
  postId: string;
  workspaceSlug: string;
  sources: MergedRequestSummary[];
  count: number;
  /** Can merge and unmerge here. */
  canEdit: boolean;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
  valueClass: string;
}) {
  const [open, setOpen] = useState(false);
  // The last row the pointer rested on. Its page stays put while the pointer
  // moves down to it, and goes when the card closes.
  const [hoverId, setHoverId] = useState<string | null>(null);
  // On narrow screens the card may shift to stay on screen; wider up it stays put under the row.
  const [narrow, setNarrow] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [unmerge, setUnmerge] = useState<{ id: string; open: boolean }>({
    id: "",
    open: false,
  });
  const prefetchUnmerge = usePrefetchUnmerge();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeLabel = useTimeLabel();

  useEffect(
    () => () => {
      clear();
      clearPreview();
    },
    [],
  );

  function clear() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  function clearPreview() {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = null;
  }
  function preview(id: string | null, delay: number) {
    clearPreview();
    if (delay === 0) setHoverId(id);
    else previewTimer.current = setTimeout(() => setHoverId(id), delay);
  }
  function show(next: boolean, delay: number) {
    clear();
    timer.current = setTimeout(() => {
      if (next) setNarrow(window.innerWidth < 640);
      setOpen(next);
      if (!next) preview(null, 0);
    }, delay);
  }
  function openNow(next: boolean) {
    clear();
    preview(null, 0);
    if (next) setNarrow(window.innerWidth < 640);
    setOpen(next);
  }
  function openRequest(slug: string) {
    openNow(false);
    if (onOpenRequest) onOpenRequest(slug);
    else window.location.assign(requestHref(slug));
  }

  const active = hoverId
    ? sources.find((source) => source.id === hoverId)
    : undefined;
  const stack = sources.slice(0, 3);
  const more = count - sources.length;

  return (
    <>
      <Popover open={open} onOpenChange={openNow}>
        <PopoverAnchor asChild>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => openNow(!open)}
            onPointerEnter={(event) =>
              event.pointerType === "mouse" && show(true, OPEN_DELAY)
            }
            onPointerLeave={(event) =>
              event.pointerType === "mouse" && show(false, CLOSE_DELAY)
            }
            className={cn(valueClass, open && activeClass)}
          >
            {stack.length > 0 ? (
              <span className="flex shrink-0 items-center">
                {stack.map((source, index) => (
                  <span
                    key={source.id}
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full bg-[#F1F1EF] ring-2 ring-background dark:bg-[#2A2A2A]",
                      index > 0 && "-ml-1.5",
                    )}
                  >
                    <StatusIcon
                      status={source.roadmapStatus ?? "pending"}
                      className="size-3.5"
                    />
                  </span>
                ))}
              </span>
            ) : null}
            <span className="truncate">
              {count} {count === 1 ? "request" : "requests"}
            </span>
          </button>
        </PopoverAnchor>
        <PopoverContent
          unstyled
          align="start"
          sideOffset={6}
          // The card grows downwards as a page opens; flipping it above would move the rows under the pointer.
          avoidCollisions={narrow}
          collisionPadding={12}
          sticky="always"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onPointerEnter={clear}
          onPointerLeave={(event) =>
            event.pointerType === "mouse" && show(false, CLOSE_DELAY)
          }
          // Fits the card, so the room checks measure the card itself.
          className={cn("w-auto", notion.font)}
        >
          <div
            className={cn(
              sheetClass,
              "flex w-[360px] max-w-[calc(100vw-24px)] flex-col overflow-hidden",
            )}
          >
            <div className="flex flex-col pt-1.5 pb-1.5">
              <p
                className={cn(
                  "flex h-[26px] items-center px-3.5 text-xs font-medium",
                  notion.label,
                )}
              >
                Merged into this
              </p>
              <div className="flex flex-col px-1">
                {sources.map((source) => (
                  <Link
                    key={source.id}
                    href={requestHref(source.slug)}
                    // Resting on a row opens its page below; moving down the list swaps it at once.
                    onPointerEnter={(event) =>
                      event.pointerType === "mouse" &&
                      preview(source.id, hoverId ? 0 : PREVIEW_DELAY)
                    }
                    onPointerLeave={(event) =>
                      event.pointerType === "mouse" &&
                      !hoverId &&
                      clearPreview()
                    }
                    onFocus={() => preview(source.id, 0)}
                    onClick={(event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.button !== 0
                      )
                        return;
                      event.preventDefault();
                      openRequest(source.slug);
                    }}
                    className={cn(
                      rowClass,
                      notion.hover,
                      hoverId === source.id && activeClass,
                    )}
                  >
                    <StatusIcon
                      status={source.roadmapStatus ?? "pending"}
                      className="size-4 shrink-0"
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm leading-5",
                        notion.text,
                      )}
                    >
                      {source.title || "Merged request"}
                    </span>
                    <span
                      className={cn(
                        "w-8 shrink-0 text-right text-[13px] tabular-nums",
                        notion.label,
                      )}
                    >
                      {source.upvotes ?? 0}
                    </span>
                  </Link>
                ))}
                {more > 0 ? (
                  <a
                    href="#merged-requests"
                    onClick={() => openNow(false)}
                    className={cn(
                      rowClass,
                      notion.hover,
                      notion.label,
                      "text-sm",
                    )}
                  >
                    <span className="w-4 shrink-0" />
                    {more} more in Merged requests
                  </a>
                ) : null}
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => {
                      openNow(false);
                      setMergeOpen(true);
                    }}
                    className={cn(
                      rowClass,
                      notion.hover,
                      notion.label,
                      "text-sm",
                    )}
                  >
                    <PlusPropIcon className="size-4 shrink-0" />
                    Merge another request
                  </button>
                ) : null}
              </div>
            </div>

            {active ? (
              <div
                aria-label={`${active.title || "Merged request"} preview`}
                className="flex flex-col border-t border-[#37352F]/[0.09] bg-[#FBFBFA] px-[18px] pt-2.5 pb-4 dark:border-white/[0.07] dark:bg-[#202020]"
              >
                <div className="flex h-[26px] items-center gap-1">
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-xs",
                      notion.faint,
                    )}
                  >
                    {active.boardName
                      ? `${active.boardName} / Requests`
                      : "Requests"}
                  </span>
                  {onOpenRequest ? (
                    <ActionTooltip label="Open in side peek">
                      <button
                        type="button"
                        aria-label="Open in side peek"
                        onClick={() => openRequest(active.slug)}
                        className={peekButtonClass}
                      >
                        <SidePeekIcon />
                      </button>
                    </ActionTooltip>
                  ) : null}
                  <ActionTooltip label="Open as page">
                    <Link
                      href={requestHref(active.slug)}
                      aria-label="Open as page"
                      onClick={() => openNow(false)}
                      className={peekButtonClass}
                    >
                      <ExpandIcon />
                    </Link>
                  </ActionTooltip>
                  {canEdit ? (
                    <button
                      type="button"
                      onPointerEnter={() => prefetchUnmerge(active.id)}
                      onFocus={() => prefetchUnmerge(active.id)}
                      onClick={() => {
                        openNow(false);
                        setUnmerge({ id: active.id, open: true });
                      }}
                      className={cn(
                        "ml-1 inline-flex h-6 shrink-0 cursor-pointer items-center rounded-[5px] bg-[#37352F]/[0.06] px-2 text-xs font-medium hover:bg-[#37352F]/[0.1] dark:bg-white/[0.055] dark:hover:bg-white/[0.09]",
                        notion.text,
                      )}
                    >
                      Unmerge
                    </button>
                  ) : null}
                </div>
                <p
                  className={cn(
                    "mt-1.5 line-clamp-2 text-[17px] leading-[22px] font-bold tracking-[-0.01em]",
                    notion.text,
                  )}
                >
                  {active.title || "Merged request"}
                </p>
                <div className="mt-2 flex flex-col">
                  <PreviewRow icon={StatusPropIcon} label="Status">
                    <StatusTag status={active.roadmapStatus} />
                  </PreviewRow>
                  {active.mergedAt ? (
                    <PreviewRow icon={MergePropIcon} label="Merged">
                      <span suppressHydrationWarning>
                        {timeLabel(active.mergedAt)}
                      </span>
                    </PreviewRow>
                  ) : null}
                </div>
                <Excerpt content={active.content} />
              </div>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      {canEdit ? (
        <>
          <MergePopover
            postId={postId}
            workspaceSlug={workspaceSlug}
            open={mergeOpen}
            onOpenChange={setMergeOpen}
            hideTrigger
          />
          <UnmergeDialog
            postId={unmerge.id}
            open={unmerge.open}
            onOpenChange={(next) =>
              setUnmerge((current) => ({ ...current, open: next }))
            }
          />
        </>
      ) : null}
    </>
  );
}

function PreviewRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-[26px] min-w-0 items-center gap-2">
      <Icon className={cn("size-3.5 shrink-0", notion.icon)} />
      <span className={cn("w-[76px] shrink-0 text-[13px]", notion.label)}>
        {label}
      </span>
      <span
        className={cn("flex min-w-0 items-center text-[13px]", notion.text)}
      >
        {children}
      </span>
    </div>
  );
}

function Excerpt({ content }: { content?: string | null }) {
  const text = previewText(content);
  if (!text) return null;
  return (
    <p
      className={cn(
        "mt-2.5 line-clamp-3 text-[13px] leading-[19px] text-[#5F5E5B] dark:text-[#B4B4B4]",
      )}
    >
      {text}
    </p>
  );
}
