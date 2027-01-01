"use client";

import React from "react";
import Link from "next/link";
import StatusIcon from "./StatusIcon";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import { Avatar, AvatarImage, AvatarFallback } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { getInitials } from "@/utils/user";
import { randomAvatarUrl } from "@/utils/avatar";
import RoleBadge from "@/components/global/RoleBadge";
import { RequestItemContextMenu } from "./RequestItemContextMenu";
import { getActiveRequestFlags, type RequestFlagVisual } from "@/components/global/flag-visuals";
import { Tooltip, TooltipContent, TooltipTrigger } from "@featul/ui/components/tooltip";
import type { RequestItemData } from "@/types/request";
import type { SelectionToggleMeta } from "@/components/selection/Row";
import { getRequestStaleDays } from "@/utils/request/stale";
import { getRequestLowInteractionDays } from "@/utils/request/low-interaction";
import { isActivelySnoozed } from "@featul/api/shared/snooze";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { normalizeRoadmapStatus, statusLabel } from "@/lib/roadmap";
import { canPeek } from "@/hooks/useRequestPeek";
import { useUpvote } from "@/hooks/useUpvote";
import { Clock, CommentsIcon, FlagIcon, UpvoteIcon } from "@/components/global/icons";
import { SidePeekIcon } from "./page/icons";
import { FLAG_COLOR, FLAG_KIND, STATUS_COLOR, notion, notionChip, tagColor, peekedRowClass, rowButtonClass } from "./page/notion";
import { Cell, RowLead, TableCheckbox, TableChip, gridLine, tableInset } from "./table";
import { PeekTip } from "./page/PeekTip";

/** With more flags the chips keep only their icon until the title cell has room for the words. */
export const FLAG_LABEL_FIT: Record<number, string> = {
  1: "",
  2: "hidden @[22rem]/title:inline",
  3: "hidden @[32rem]/title:inline",
};

/** A flag chip. When it is down to its icon, hovering it names the flag. A click opens the request like the row does. */
export function FlagChip({
  flag,
  count,
  href,
  onClick,
}: {
  flag: Pick<RequestFlagVisual, "key" | "label" | "Icon">;
  count: number;
  href?: string;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const [open, setOpen] = React.useState(false);
  const { key, label, Icon } = flag;
  const chip = (
    <TableChip className={cn("shrink-0", notionChip[FLAG_COLOR[FLAG_KIND[key]]].chip)}>
      <Icon aria-label={label} className="size-3 shrink-0" />
      <span ref={labelRef} className={FLAG_LABEL_FIT[count]}>
        {label}
      </span>
    </TableChip>
  );
  return (
    <Tooltip open={open} onOpenChange={(next) => setOpen(next && !labelRef.current?.offsetWidth)}>
      <TooltipTrigger asChild>
        {href ? (
          <Link href={href} onClick={onClick} tabIndex={-1} className="relative z-10 inline-flex shrink-0">
            {chip}
          </Link>
        ) : (
          <span className="relative z-10 inline-flex shrink-0">{chip}</span>
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom" className="px-2 py-1.5 text-xs font-medium">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export interface RequestItemProps {
  item: RequestItemData;
  selectionIndex?: number;
  workspaceSlug: string;
  linkBase?: string;
  /** The list's filters, carried to the request's page. Passed in so that rows don't watch the
   *  address themselves and re-render each time the side peek changes it. */
  listQuery?: string;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void;
  /** Ticking a row's box while nothing is selected starts selecting. */
  onStartSelecting?: () => void;
  disableLink?: boolean;
  /** Opens the request in the side peek instead of going to its page. */
  onOpen?: (slug: string) => void;
  /** This row's request is open in the side peek. */
  isPeeked?: boolean;
  /** The first row of its status group, which also draws the line above itself. */
  isFirst?: boolean;
  /** Someone is about to open this row: start loading its page. */
  onIntent?: (slug: string) => void;
  /** The roadmap's last column: when it last changed, in place of who asked and when. */
  showUpdated?: boolean;
  /** For a list that lets its rows be dragged. */
  liProps?: React.ComponentProps<"li">;
}

const snoozeDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

/** The quiet signals that sit after a title: stale, reported, low traction, snoozed. */
function Signals({ item }: { item: RequestItemData }) {
  const staleDays = getRequestStaleDays({
    createdAt: item.createdAt,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
    roadmapStatus: item.roadmapStatus,
  });
  const lowDays = getRequestLowInteractionDays({
    createdAt: item.createdAt,
    publishedAt: item.publishedAt,
    roadmapStatus: item.roadmapStatus,
    upvotes: item.upvotes,
    commentCount: item.commentCount,
  });
  const reports = item.reportCount || 0;
  const snoozed = isActivelySnoozed(item.snoozedUntil) && item.snoozedUntil ? new Date(item.snoozedUntil) : null;

  return (
    <>
      {staleDays != null ? (
        <TableChip className={notionChip.yellow.chip} title={`Stale for ${staleDays} day${staleDays === 1 ? "" : "s"}`}>
          <Clock aria-hidden className="size-3 opacity-70" />
          {staleDays >= 30 ? `${Math.floor(staleDays / 30)}mo` : `${staleDays}d`}
        </TableChip>
      ) : null}
      {reports >= 3 ? (
        <TableChip className={notionChip.red.chip} title={`Reported ${reports} times`}>
          <FlagIcon aria-hidden className="size-3 opacity-70" />
          {reports}
        </TableChip>
      ) : null}
      {lowDays != null ? (
        <TableChip className={notionChip.gray.chip} title={`No upvotes or comments for ${lowDays} day${lowDays === 1 ? "" : "s"}`}>
          Low traction
        </TableChip>
      ) : null}
      {snoozed ? (
        <TableChip className={notionChip.blue.chip} title={`Snoozed until ${snoozeDate.format(snoozed)}`}>
          Snoozed · {snoozeDate.format(snoozed)}
        </TableChip>
      ) : null}
    </>
  );
}

/** The vote count as plain text that still votes: a caret appears beside it, blue once voted. */
function VoteCell({ item }: { item: RequestItemData }) {
  const { upvotes, hasVoted, isPending, handleVote } = useUpvote({
    postId: item.id,
    initialUpvotes: item.upvotes,
    initialHasVoted: item.hasVoted,
  });
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        handleVote(event);
      }}
      disabled={isPending}
      aria-pressed={hasVoted}
      aria-label={hasVoted ? `Remove upvote, ${upvotes} votes` : `Upvote, ${upvotes} votes`}
      className={cn(
        "group/vote relative z-10 -mr-1 flex h-6 cursor-pointer items-center gap-1 rounded-[5px] px-1 text-sm tabular-nums",
        notion.hover,
        hasVoted ? "text-[#2383E2]" : notion.text,
      )}
    >
      <UpvoteIcon
        aria-hidden
        className={cn(
          "size-3 transition-opacity",
          hasVoted ? "opacity-100" : cn("opacity-0 group-hover/request:opacity-100 group-focus-visible/vote:opacity-100", notion.icon),
        )}
      />
      {upvotes}
    </button>
  );
}

function RequestItemBase({
  item,
  selectionIndex,
  workspaceSlug,
  linkBase,
  listQuery,
  isSelecting,
  isSelected,
  onToggle,
  onStartSelecting,
  disableLink,
  onOpen,
  isPeeked,
  isFirst,
  onIntent,
  showUpdated = false,
  liProps,
}: RequestItemProps) {
  const timeLabel = useTimeLabel();
  const queryString = listQuery ? `?${listQuery}` : "";
  const base = linkBase || `/workspaces/${workspaceSlug}`;
  const href = `${base}/requests/${item.slug}${queryString}`;
  const title = item.title ?? "";
  const displayTitle = title.length > 110 ? `${title.slice(0, 110).trimEnd()}…` : title;
  const isSelectingMode = Boolean(isSelecting);
  const isSelectedMode = Boolean(isSelected);
  const isLinkDisabled = Boolean(disableLink);
  const authorLabel = item.isAnonymous ? "Guest" : item.authorName || "Guest";
  const isSnoozed = isActivelySnoozed(item.snoozedUntil);
  const status = normalizeRoadmapStatus(item.roadmapStatus);
  const statusChip = notionChip[STATUS_COLOR[status]];
  const tags = item.tags ?? [];
  const shownTags = tags.slice(0, 2);
  const flags = getActiveRequestFlags(item);

  // Like Notion: a click opens the side peek even while rows are picked. The box picks,
  // and once some are picked, shift or ⌘ click adds to them.
  const openPeek = React.useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      // Phones have no peek and no boxes, so there a tap still picks the row.
      if (isSelectingMode && (e.shiftKey || e.metaKey || e.ctrlKey || !canPeek())) {
        e.preventDefault();
        onToggle?.(!isSelectedMode, { shiftKey: e.shiftKey });
        return;
      }
      if (!onOpen || !canPeek()) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onOpen(item.slug);
    },
    [isSelectingMode, isSelectedMode, onToggle, onOpen, item.slug],
  );
  const handleCheck = React.useCallback(
    (checked: boolean, meta?: SelectionToggleMeta) => {
      if (!isSelectingMode) onStartSelecting?.();
      onToggle?.(checked, meta);
    },
    [isSelectingMode, onStartSelecting, onToggle],
  );

  // A short rest on the row counts as intent; passing over it on the way elsewhere doesn't.
  const intentTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelIntent = React.useCallback(() => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    intentTimer.current = null;
  }, []);
  const signalIntent = React.useCallback(
    (delay: number) => {
      if (!onIntent || isLinkDisabled) return;
      cancelIntent();
      intentTimer.current = setTimeout(() => onIntent(item.slug), delay);
    },
    [onIntent, isLinkDisabled, cancelIntent, item.slug],
  );
  React.useEffect(() => cancelIntent, [cancelIntent]);

  const createdAt = item.publishedAt ?? item.createdAt;
  const updatedAt = item.updatedAt ?? createdAt;

  return (
    <li
      {...liProps}
      className={cn("list-none", liProps?.className)}
      data-request-select-index={isSelectingMode ? selectionIndex : undefined}
      onPointerEnter={() => signalIntent(120)}
      onPointerLeave={cancelIntent}
      onPointerDown={() => signalIntent(0)}
      onFocus={() => signalIntent(0)}
    >
      <RequestItemContextMenu
        item={item}
        workspaceSlug={workspaceSlug}
        requestHref={href}
        listKey={workspaceSlug}
        isSelecting={isSelectingMode}
        isSelected={isSelectedMode}
        onToggle={onToggle}
        className={cn(
          "group/request group/row relative flex h-(--table-row) text-sm",
          tableInset,
          notion.font,
          notion.text,
          isSelectingMode && "select-none",
        )}
      >
        <div
          data-row-body
          className={cn(
            "relative flex min-w-0 flex-1 border-b",
            isFirst && "border-t",
            gridLine,
            isSelectedMode
              ? "bg-[#2383E2]/[0.07] dark:bg-[#2383E2]/[0.14]"
              : isPeeked
                ? peekedRowClass
                : "group-hover/request:bg-[#37352F]/[0.025] dark:group-hover/request:bg-white/[0.025]",
          )}
        >
          {isLinkDisabled ? null : (
            <Link
              href={href}
              onClick={openPeek}
              aria-current={isPeeked ? "true" : undefined}
              className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2383E2]"
              aria-label={displayTitle}
            />
          )}
          <Cell column="request" className="@container/title gap-2">
            <RowLead
              selecting={isSelectingMode}
              icon={<StatusIcon status={status} className="size-3.5 shrink-0" />}
              checkbox={
                <TableCheckbox
                  checked={isSelectedMode}
                  label={isSelectedMode ? "Deselect request" : "Select request"}
                  onCheckedChange={handleCheck}
                  className={cn(
                    !isSelectingMode && "opacity-0 group-hover/request:opacity-100 focus-visible:opacity-100",
                  )}
                />
              }
            />
            <span
              className={cn(
                "min-w-0 shrink truncate font-medium",
                isSnoozed && notion.label,
              )}
            >
              {displayTitle}
            </span>
            {item.isPrivate ? (
              <span title="Team only" aria-label="Team only" className="inline-flex shrink-0">
                <WorkspaceMark slug={workspaceSlug} className="size-3.5" />
              </span>
            ) : null}
            {flags.length ? (
              <span className="flex shrink-0 items-center gap-1">
                {flags.map((flag) => (
                  <FlagChip
                    key={flag.key}
                    flag={flag}
                    count={flags.length}
                    href={isLinkDisabled ? undefined : href}
                    onClick={openPeek}
                  />
                ))}
              </span>
            ) : null}
            <span className="flex min-w-0 shrink-0 items-center gap-1">
              <Signals item={item} />
            </span>
            {isLinkDisabled ? null : (
              <PeekTip>
                <Link
                  href={href}
                  onClick={openPeek}
                  tabIndex={-1}
                  aria-hidden
                  className={cn(
                    rowButtonClass,
                    "group-hover/request:flex",
                    notion.label,
                  )}
                >
                  <SidePeekIcon className="size-3" />
                  OPEN
                </Link>
              </PeekTip>
            )}
          </Cell>
          <Cell column="status">
            <span className={cn("inline-flex h-5 min-w-0 items-center gap-1.5 rounded-full px-2 text-xs whitespace-nowrap", statusChip.chip)}>
              <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", statusChip.dot)} />
              <span className="truncate">{statusLabel(status)}</span>
            </span>
          </Cell>
          <Cell column="board">
            {item.boardName?.trim() ? (
              <TableChip className={notionChip[tagColor(item.boardSlug || item.boardName)].chip} title={item.boardName}>
                <span className="truncate">{item.boardName}</span>
              </TableChip>
            ) : null}
          </Cell>
          <Cell column="tags" className="gap-1 overflow-hidden">
            {shownTags.map((tag) => (
              <TableChip key={tag.id} className={notionChip[tagColor(tag.slug || tag.name)].chip} title={tag.name}>
                <span className="truncate">{tag.name}</span>
              </TableChip>
            ))}
            {tags.length > shownTags.length ? (
              <span className={cn("shrink-0 text-xs tabular-nums", notion.faint)} title={tags.map((t) => t.name).join(", ")}>
                +{tags.length - shownTags.length}
              </span>
            ) : null}
          </Cell>
          <Cell column="votes">
            {/* A vote cast in the side peek starts the cell over with the new count. */}
            <VoteCell key={`${item.upvotes}:${item.hasVoted}`} item={item} />
          </Cell>
          <Cell column="replies" className={cn("tabular-nums", notion.label)}>
            {item.commentCount > 0 ? (
              <span className="inline-flex items-center gap-1" title={`${item.commentCount} comments`}>
                <CommentsIcon aria-hidden className={cn("size-3", notion.icon)} />
                {item.commentCount}
              </span>
            ) : (
              <span className={notion.placeholder}>0</span>
            )}
          </Cell>
          {showUpdated ? (
            <Cell column="updated" last className={notion.label}>
              <time dateTime={updatedAt} suppressHydrationWarning className="truncate">
                {timeLabel(updatedAt)}
              </time>
            </Cell>
          ) : (
            <>
              <Cell column="author" className="gap-2">
                <Avatar className="relative size-5 shrink-0 overflow-visible bg-muted">
                  <AvatarImage src={item.authorImage || randomAvatarUrl(item.id || item.slug)} alt="" />
                  <AvatarFallback className="text-[9px]">{getInitials(authorLabel)}</AvatarFallback>
                  <RoleBadge role={item.role} isOwner={item.isOwner} isFeatul={item.isFeatul} />
                </Avatar>
                <span className="min-w-0 truncate">{authorLabel}</span>
              </Cell>
              <Cell column="created" last className={notion.label}>
                <time dateTime={createdAt} suppressHydrationWarning className="truncate">
                  {timeLabel(createdAt)}
                </time>
              </Cell>
            </>
          )}
        </div>
      </RequestItemContextMenu>
    </li>
  );
}

export default React.memo(RequestItemBase);
