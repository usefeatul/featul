"use client";

import React, { useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { OpenExternalIcon } from "@/components/global/icons";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { normalizeRoadmapStatus, statusLabel } from "@/lib/roadmap";
import { previewText } from "@/lib/post/plain";
import type { MergedRequestSummary } from "@/types/request";
import StatusIcon from "../StatusIcon";
import { UnmergeTrigger } from "../Unmerge";
import {
  BoardPropIcon,
  MergePropIcon,
  PersonPropIcon,
  StatusPropIcon,
} from "./icons";
import { notion, notionChip, STATUS_COLOR, tagColor } from "./notion";

/**
 * The requests merged into this one, as Notion toggles. Closed, a row says what
 * it is and how many votes it brought; open, it is a small page: its
 * properties, its first lines, and a way to open or unmerge it.
 */
export function MergedToggles({
  sources,
  canUnmerge,
  requestHref,
  onOpenRequest,
}: {
  sources: MergedRequestSummary[];
  canUnmerge: boolean;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="-ml-1.5 flex flex-col">
      {sources.map((source) => (
        <MergedToggle
          key={source.id}
          source={source}
          open={open.has(source.id)}
          onToggle={() => toggle(source.id)}
          canUnmerge={canUnmerge}
          requestHref={requestHref}
          onOpenRequest={onOpenRequest}
        />
      ))}
    </div>
  );
}

function MergedToggle({
  source,
  open,
  onToggle,
  canUnmerge,
  requestHref,
  onOpenRequest,
}: {
  source: MergedRequestSummary;
  open: boolean;
  onToggle: () => void;
  canUnmerge: boolean;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
}) {
  const timeLabel = useTimeLabel();
  const status = normalizeRoadmapStatus(source.roadmapStatus || "pending");
  const statusChip = notionChip[STATUS_COLOR[status]];
  const boardChip =
    notionChip[tagColor(source.boardSlug || source.boardName || "board")];
  const date = source.mergedAt || source.publishedAt || source.createdAt;
  const votes = source.upvotes ?? 0;
  const title = source.title || "Merged request";
  const text = previewText(source.content);
  const bodyId = `merged-${source.id}`;

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onToggle}
        className={cn(
          "flex min-h-[34px] w-full cursor-pointer items-center gap-1.5 rounded-[6px] px-1.5 text-left",
          notion.hover,
        )}
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          className={cn(
            "size-4 shrink-0 transition-transform duration-150",
            open && "rotate-90",
            notion.icon,
          )}
        >
          <path d="M6 4v8l5-4z" fill="currentColor" />
        </svg>
        <StatusIcon status={status} className="size-[18px] shrink-0" />
        <span
          className={cn(
            "ml-0.5 min-w-0 flex-1 truncate text-[15px] leading-5 font-medium",
            notion.text,
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            "shrink-0 text-[13px] whitespace-nowrap tabular-nums",
            notion.faint,
          )}
          suppressHydrationWarning
        >
          {votes} {votes === 1 ? "vote" : "votes"}
          {date ? ` · ${timeLabel(date)}` : ""}
        </span>
      </button>

      {open ? (
        <div
          id={bodyId}
          className="flex flex-col pt-1 pb-3.5 pl-[54px] max-sm:pl-[30px]"
        >
          <div className="flex flex-col">
            <Property icon={StatusPropIcon} label="Status">
              <span
                className={cn(
                  "inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-[13px]",
                  statusChip.chip,
                )}
              >
                <span
                  className={cn("size-[7px] rounded-full", statusChip.dot)}
                />
                {statusLabel(status)}
              </span>
            </Property>
            {source.authorName ? (
              <Property icon={PersonPropIcon} label="Requested by">
                <span className="flex min-w-0 items-center gap-2">
                  <PersonAvatar
                    name={source.authorName}
                    image={source.authorImage}
                    seed={source.authorId || source.authorName}
                    className="size-5 shrink-0 rounded-[50%] after:hidden"
                  />
                  <span className={cn("truncate text-sm", notion.text)}>
                    {source.authorName}
                  </span>
                </span>
              </Property>
            ) : null}
            {source.boardName ? (
              <Property icon={BoardPropIcon} label="Board">
                <span
                  className={cn(
                    "inline-flex h-[22px] items-center rounded-[4px] px-[7px] text-[13px]",
                    boardChip.chip,
                  )}
                >
                  {source.boardName}
                </span>
              </Property>
            ) : null}
          </div>

          {text ? (
            <p
              className={cn(
                "mt-2.5 line-clamp-3 text-sm leading-[21px]",
                "text-[#5F5E5B] dark:text-[#B4B4B4]",
              )}
            >
              {text}
            </p>
          ) : null}

          <div className="mt-2.5 flex items-center gap-4">
            <Link
              href={requestHref(source.slug)}
              onClick={(event) => {
                if (
                  !onOpenRequest ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.button !== 0
                )
                  return;
                event.preventDefault();
                onOpenRequest(source.slug);
              }}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#337EA9] hover:underline dark:text-[#529CCA] [&_svg]:size-3.5"
            >
              <OpenExternalIcon />
              Open request
            </Link>
            {canUnmerge ? (
              <UnmergeTrigger postId={source.id}>
                {({ onOpen, onPrefetch }) => (
                  <button
                    type="button"
                    onClick={onOpen}
                    onPointerEnter={onPrefetch}
                    onFocus={onPrefetch}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#C4554D] hover:underline dark:text-[#E16F64]"
                  >
                    <MergePropIcon className="size-3.5" />
                    Unmerge
                  </button>
                )}
              </UnmergeTrigger>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Property({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[30px] min-w-0 items-center gap-2">
      <Icon className={cn("size-3.5 shrink-0", notion.icon)} />
      <span
        className={cn(
          "w-[110px] shrink-0 text-sm max-sm:w-[96px]",
          notion.label,
        )}
      >
        {label}
      </span>
      <span className="flex min-w-0 items-center">{children}</span>
    </div>
  );
}
