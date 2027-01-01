"use client";

import React from "react";
import Link from "next/link";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import {
  ArchiveIcon,
  ChangelogIcon,
  CheckCircle,
  CommentsIcon,
} from "@/components/global/icons";
import {
  STATUS_COLOR,
  notion,
  notionChip,
} from "@/components/requests/page/notion";
import { BarTip } from "@/components/requests/page/RequestBar";
import { renderCommentMentions } from "@/components/comments/mentionText";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { getInitials } from "@/utils/user";
import {
  resolveNotificationHref,
  type NotificationItem,
} from "@/components/subdomain/NotificationsPanel";
import { InboxLike, InboxReply, type InboxViewer } from "./InboxReply";

/** Markdown comments read as plain text in a quote. */
function plainText(item: NotificationItem) {
  const text = item.excerpt?.trim() ?? "";
  if (item.format !== "markdown") return text;
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^[#>\-*+]+\s+/gm, "")
    .replace(/[*_~`]+/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const iconButton = cn(
  "flex size-6 cursor-pointer items-center justify-center transition-colors [border-radius:4px] [&_svg]:size-[15px]",
  notion.icon,
  "hover:bg-black/[0.06] hover:text-[#37352F] dark:hover:bg-white/[0.08] dark:hover:text-[#D4D4D4]",
);

export default function InboxRow({
  item,
  open,
  viewer,
  onOpenChange,
  onNavigate,
  onMarkRead,
  onArchive,
  onLike,
}: {
  item: NotificationItem;
  /** The reply box is showing. */
  open: boolean;
  viewer?: InboxViewer;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
  onMarkRead: () => void;
  onArchive: (archived: boolean) => void;
  onLike: () => void;
}) {
  const timeLabel = useTimeLabel();
  const isRequest = item.type !== "changelog";
  const title = (isRequest ? item.postTitle : item.entryTitle) || "Untitled";
  const quote = isRequest ? plainText(item) : "";
  const canReply =
    isRequest && Boolean(item.canReply && item.postId && item.commentId);
  const unread = !item.isRead;
  const when = timeLabel(
    typeof item.createdAt === "string"
      ? item.createdAt
      : item.createdAt.toISOString(),
  );
  const status = normalizeRoadmapStatus(item.postStatus || "pending");

  return (
    <li
      className={cn(
        "group/inbox relative flex gap-2.5 rounded-md px-2.5 py-2 transition-colors",
        open
          ? "bg-black/[0.04] dark:bg-white/[0.055]"
          : "hover:bg-black/[0.03] dark:hover:bg-white/[0.035]",
      )}
      onClick={() => {
        if (!canReply) return;
        onMarkRead();
        onOpenChange(true);
      }}
    >
      <Avatar className="mt-px size-6 shrink-0">
        <AvatarImage src={item.authorImage ?? ""} alt="" />
        <AvatarFallback className="text-[10px] font-semibold">
          {getInitials(item.authorName || "Guest")}
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn("m-0 text-sm leading-5", notion.label)}>
          <span
            className={cn(
              "font-medium",
              unread ? notion.text : "text-[#5F5E5B] dark:text-[#B8B8B6]",
            )}
          >
            {item.authorName || "Guest"}
          </span>{" "}
          mentioned you in{isRequest ? "" : " a changelog"}
          <time
            className={cn("ml-1.5 text-xs", notion.faint)}
            dateTime={new Date(item.createdAt).toISOString()}
          >
            {when}
          </time>
        </p>

        <Link
          href={resolveNotificationHref(item, "workspace")}
          onClick={(event) => {
            event.stopPropagation();
            onMarkRead();
            onNavigate();
          }}
          className={cn(
            "flex w-fit max-w-full items-center gap-1.5 text-sm font-medium leading-5",
            notion.text,
          )}
        >
          {isRequest ? (
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                notionChip[STATUS_COLOR[status]].dot,
              )}
            />
          ) : (
            <ChangelogIcon
              aria-hidden
              className={cn("size-3.5 shrink-0", notion.icon)}
            />
          )}
          <span className={cn("truncate", notion.link)}>{title}</span>
        </Link>

        {quote ? (
          <blockquote
            className={cn(
              "m-0 border-l-2 border-[#E3E2E0] pl-2.5 text-sm leading-[21px] whitespace-pre-line wrap-break-word dark:border-white/15",
              unread
                ? "text-[#37352F]/90 dark:text-[#D4D4D4]/90"
                : notion.label,
              !open && "line-clamp-3",
            )}
          >
            {renderCommentMentions(quote, item.mentionNames ?? [])}
          </blockquote>
        ) : null}

        {canReply ? (
          open ? (
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <InboxLike item={item} onToggle={onLike} />
              </div>
              <InboxReply
                item={item}
                viewer={viewer}
                onDone={() => onOpenChange(false)}
              />
            </div>
          ) : item.likes ? (
            <div className="flex pt-1">
              <InboxLike item={item} onToggle={onLike} />
            </div>
          ) : null
        ) : null}
      </div>

      {/* The unread dot keeps its own lane so text never shifts. */}
      <div className="flex w-2 shrink-0 justify-center pt-[7px]">
        {unread ? (
          <span
            aria-label="Unread"
            className="size-2 rounded-full bg-[#2383E2] dark:bg-[#529CCA]"
          />
        ) : null}
      </div>

      <div
        className={cn(
          "absolute right-2 top-1.5 hidden items-center gap-px border p-0.5 shadow-sm [border-radius:6px] group-hover/inbox:flex group-focus-within/inbox:flex",
          "border-black/10 bg-white dark:border-white/10 dark:bg-[#252525]",
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {canReply && !open ? (
          <BarTip label="Reply">
            <button
              type="button"
              aria-label="Reply"
              className={iconButton}
              onClick={() => {
                onMarkRead();
                onOpenChange(true);
              }}
            >
              <CommentsIcon />
            </button>
          </BarTip>
        ) : null}
        {unread ? (
          <BarTip label="Mark as read">
            <button
              type="button"
              aria-label="Mark as read"
              className={iconButton}
              onClick={onMarkRead}
            >
              <CheckCircle />
            </button>
          </BarTip>
        ) : null}
        <BarTip label={item.isArchived ? "Move to inbox" : "Archive"}>
          <button
            type="button"
            aria-label={item.isArchived ? "Move to inbox" : "Archive"}
            className={iconButton}
            onClick={() => onArchive(!item.isArchived)}
          >
            <ArchiveIcon />
          </button>
        </BarTip>
      </div>
    </li>
  );
}
