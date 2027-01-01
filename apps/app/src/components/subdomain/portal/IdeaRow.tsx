"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { CommentsIcon, PinIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion, peekedRowClass, rowButtonClass } from "@/components/requests/page/notion";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { portalStatusLabel as statusLabel } from "../StatusChip";
import { canPeek } from "@/hooks/useRequestPeek";
import { getPrivacySafeDisplayUser } from "@/utils/user";
import type { RequestItemData } from "@/types/request";
import { VoterStack } from "./voters";
import { PeekTip } from "@/components/requests/page/PeekTip";

/** A plain click, not one that asks for a new tab or window. */
function isPlainClick(event: React.MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * One idea on the portal (Paper "Portal · UserJot layout × Notion", option 2): the upvote,
 * the title with who asked and its status, then comments and the latest upvoters.
 * A click opens it in the side peek where there is room, or as a page where there isn't.
 */
function IdeaRowBase({
  item,
  href,
  peeked = false,
  showBoard = false,
  hidePublicMemberIdentity = false,
  onOpen,
  onVoteChange,
}: {
  item: RequestItemData;
  href: string;
  peeked?: boolean;
  showBoard?: boolean;
  hidePublicMemberIdentity?: boolean;
  onOpen: (slug: string) => void;
  onVoteChange?: (id: string, upvotes: number, hasVoted: boolean) => void;
}) {
  const author = getPrivacySafeDisplayUser(
    { name: item.authorName || "Guest", image: item.authorImage || undefined, email: "" },
    hidePublicMemberIdentity,
    item.id || item.slug,
  ).name;
  const status = normalizeRoadmapStatus(item.roadmapStatus || "pending");

  const open = (event: React.MouseEvent) => {
    if (!isPlainClick(event) || !canPeek()) return;
    event.preventDefault();
    onOpen(item.slug);
  };

  return (
    <article
      className={cn(
        "group relative flex min-h-[68px] items-center gap-4 rounded-lg py-2.5 pr-2.5 pl-2 transition-colors",
        "hover:bg-[#F7F7F5] dark:hover:bg-white/[0.035]",
        notion.font,
        peeked && peekedRowClass,
      )}
    >
      <Link
        href={href}
        onClick={open}
        aria-label={item.title}
        className="absolute inset-0 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
      />

      <div className="relative z-10 shrink-0">
        <UpvoteButton
          postId={item.id}
          upvotes={item.upvotes}
          hasVoted={item.hasVoted}
          className="h-8 w-16 justify-center rounded-[9px] px-0 text-[13px] font-medium"
          onChange={(next) => onVoteChange?.(item.id, next.upvotes, next.hasVoted)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <div className="flex min-w-0 items-center gap-2.5">
          <h3 className={cn("m-0 flex min-w-0 items-center gap-1.5 text-[15px] font-medium leading-[18px]", notion.text)}>
            {item.isPinned ? <PinIcon aria-label="Pinned" className={cn("size-3.5 shrink-0", notion.icon)} /> : null}
            <span className="truncate">{item.title}</span>
          </h3>
          <PeekTip>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                onOpen(item.slug);
              }}
              className={cn(rowButtonClass, "ml-0 max-lg:hidden! group-hover:flex", notion.label)}
            >
              <SidePeekIcon className="size-[11px]" />
              Open
            </button>
          </PeekTip>
        </div>
        <div className="flex min-w-0 items-center gap-2 text-[13px] leading-4">
          <span className={cn("truncate", notion.faint)}>{author}</span>
          <StatusIcon status={status} className="size-[13px] shrink-0" />
          <span className={cn("shrink-0", notion.label)}>{statusLabel(status)}</span>
          {showBoard && item.boardName ? (
            <span className={cn("peek-fold hidden min-w-0 truncate sm:inline", notion.faint)}>· {item.boardName}</span>
          ) : null}
        </div>
      </div>

      <div className={cn("peek-fold flex w-10 shrink-0 items-center gap-[5px] text-[13px] tabular-nums", notion.faint)}>
        <CommentsIcon aria-hidden className="size-3.5 text-[#C7C6C3] dark:text-[#5A5A5A]" />
        {item.commentCount}
        <span className="sr-only">comments</span>
      </div>

      <div className="peek-fold hidden w-[58px] shrink-0 justify-end sm:flex">
        <VoterStack voters={item.publicVoters ?? []} max={3} />
      </div>
    </article>
  );
}

export const IdeaRow = React.memo(IdeaRowBase);
