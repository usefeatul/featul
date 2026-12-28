"use client";

import React from "react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@featul/ui/components/hover-card";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { TagDot } from "@/components/global/tag";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import type { RequestItemData } from "@/types/request";
import StatusIcon from "./StatusIcon";
import { requestBadgeClass } from "./styles";

/** The description as plain words, for a short excerpt. */
function toExcerpt(content: string | null) {
  return (content ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(^|\s)(#{1,6}|>|[-*+])\s+/g, "$1")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);
}

/** A glance at a request without leaving the list, shown on hovering its title. */
export default function RequestPreviewCard({
  item,
  authorLabel,
  children,
}: {
  item: RequestItemData;
  authorLabel: string;
  /** The hover target; it has to take a ref. */
  children: React.ReactElement;
}) {
  // Onboarding posts hold structured steps, which don't read as an excerpt.
  const excerpt = item.isOnboarding ? "" : toExcerpt(item.content);
  const tags = item.tags ?? [];

  return (
    <HoverCard>
      <HoverCardTrigger asChild delay={500}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent side="bottom" align="start" className="w-[316px] rounded-[16px]!" innerClassName="space-y-2.5 rounded-[12px]! p-3">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <StatusIcon status={normalizeRoadmapStatus(item.roadmapStatus)} className="size-4" />
          <span className="truncate">{item.boardName}</span>
        </div>
        <p className="text-sm font-semibold leading-snug text-foreground">{item.title}</p>
        {excerpt ? (
          <p className="line-clamp-3 text-[13px] leading-5 text-muted-foreground">{excerpt}</p>
        ) : null}
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span key={tag.id} className={cn(requestBadgeClass, "h-6 rounded-[8px] px-[9px] text-xs")}>
                <TagDot />
                {tag.name}
              </span>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3 pt-1 text-xs tabular-nums text-muted-foreground">
          <span>
            {item.upvotes} {item.upvotes === 1 ? "upvote" : "upvotes"} · {item.commentCount}{" "}
            {item.commentCount === 1 ? "comment" : "comments"}
          </span>
          {/* The same picture as the row, stand-in included. */}
          <Avatar className="size-6 rounded-[8px]">
            <AvatarImage src={item.authorImage || randomAvatarUrl(item.id || item.slug)} alt={authorLabel} className="rounded-[inherit]" />
            <AvatarFallback className="rounded-[inherit]">{getInitials(authorLabel)}</AvatarFallback>
          </Avatar>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
