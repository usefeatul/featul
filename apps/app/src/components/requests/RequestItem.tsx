"use client";

import { TagDot } from "@/components/global/tag";
import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import StatusIcon from "./StatusIcon";
import { CommentsIcon } from "@/components/global/icons";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { getInitials } from "@/utils/user";
import { randomAvatarUrl } from "@/utils/avatar";
import RoleBadge from "@/components/global/RoleBadge";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { RequestItemContextMenu } from "./RequestItemContextMenu";
import { ReportIndicator } from "./ReportIndicator";
import { StaleMark } from "./StaleIndicator";
import { LowInteractionMark } from "./LowInteractionIndicator";
import { SnoozeIndicator } from "./SnoozeIndicator";
import { getActiveRequestFlags } from "@/components/global/flag-visuals";
import type { RequestItemData } from "@/types/request";
import type { TagSummary } from "@/types/post";
import { SelectionControl } from "@/components/selection/SelectionControl";
import {
  getSelectableRowClassName,
  type SelectionToggleMeta,
} from "@/components/selection/Row";
import { getRequestStaleDays } from "@/utils/request/stale";
import { getRequestLowInteractionDays } from "@/utils/request/low-interaction";
import { isActivelySnoozed } from "@featul/api/shared/snooze";
import { relativeTime } from "@/lib/time";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { requestBadgeClass } from "./styles";
import BoardDot from "@/components/global/BoardDot";
import { canPeek } from "@/hooks/useRequestPeek";

interface RequestItemProps {
  item: RequestItemData;
  selectionIndex?: number;
  workspaceSlug: string;
  linkBase?: string;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void;
  disableLink?: boolean;
  /** Opens the request in the side peek instead of going to its page. */
  onOpen?: (slug: string) => void;
  /** This row's request is open in the side peek. */
  isPeeked?: boolean;
  /** Someone is about to open this row: start loading its page. */
  onIntent?: (slug: string) => void;
}

// Small capitals on a phone; roomier and as written once there's width for it.
const rowChipClass = "lg:h-[22px] lg:rounded-[7px] lg:bg-muted/70 lg:px-2 lg:text-xs lg:normal-case lg:tracking-normal dark:lg:bg-white/[0.055]";

const metaChipInnerClass = cn(
  requestBadgeClass,
  "max-w-[9.5rem] uppercase tracking-[0.06em]",
  rowChipClass,
);

function RequestMetaChip({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={metaChipInnerClass}>
      <span
        className="inline-flex min-w-0 max-w-full items-center gap-1.5"
        title={title}
      >
        {children}
      </span>
    </span>
  );
}

function RequestBoardChip({ name, slug }: { name: string; slug: string }) {
  return (
    <RequestMetaChip title={name}>
      <BoardDot boardSlug={slug} />
      <span className="min-w-0 truncate uppercase tracking-wide lg:normal-case lg:tracking-normal">{name}</span>
    </RequestMetaChip>
  );
}

export function RequestTagPills({
  tags,
  expanded = false,
}: {
  tags?: TagSummary[];
  expanded?: boolean;
}) {
  const list = tags ?? [];
  if (list.length === 0) return null;

  const visible = expanded ? list : list.slice(0, 2);
  const extra = list.length - visible.length;

  return (
    <div
      className={
        expanded
          ? "contents"
          : "hidden min-w-0 shrink-0 flex-row-reverse items-center gap-1.5 xl:flex"
      }
    >
      {visible.map((tag) => (
        <RequestMetaChip key={tag.id} title={tag.name}>
          <TagDot />
          <span className="min-w-0 truncate">{tag.name}</span>
        </RequestMetaChip>
      ))}
      {extra > 0 ? (
        <span className={cn(metaChipInnerClass, "tabular-nums")}>+{extra}</span>
      ) : null}
    </div>
  );
}

export function RequestEngagementChip({
  postId,
  upvotes,
  hasVoted,
  commentCount,
  showComments = false,
}: {
  postId: string;
  upvotes: number;
  hasVoted?: boolean;
  commentCount: number;
  showComments?: boolean;
}) {
  return (
    <span className="inline-flex shrink-0 flex-row-reverse items-center gap-1.5 tabular-nums lg:gap-3">
      <span
        className={cn(
          requestBadgeClass,
          "gap-1 text-muted-foreground/70",
          rowChipClass,
          "lg:min-w-12 lg:gap-[5px]",
          !showComments && "hidden sm:inline-flex",
        )}
        title={`${commentCount} comments`}
      >
        <CommentsIcon aria-hidden className="size-3" />
        <span>{commentCount}</span>
      </span>
      <UpvoteButton
        postId={postId}
        upvotes={upvotes}
        hasVoted={hasVoted}
        className={cn(
          "relative z-10 h-5 gap-1 px-2 text-[10px] font-medium leading-none lg:h-6 lg:min-w-[52px] lg:justify-center lg:gap-1 lg:rounded-[8px]! lg:px-2 lg:text-xs",
        )}
      />
    </span>
  );
}

function RequestItemBase({
  item,
  selectionIndex,
  workspaceSlug,
  linkBase,
  isSelecting,
  isSelected,
  onToggle,
  disableLink,
  onOpen,
  isPeeked,
  onIntent,
}: RequestItemProps) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString()
    ? `?${searchParams.toString()}`
    : "";
  const base = linkBase || `/workspaces/${workspaceSlug}`;
  const href = `${base}/requests/${item.slug}${queryString}`;
  const title = item.title ?? "";
  const displayTitle =
    title.length > 110 ? `${title.slice(0, 110).trimEnd()}…` : title;
  const isSelectingMode = Boolean(isSelecting);
  const isSelectedMode = Boolean(isSelected);
  const isLinkDisabled = Boolean(disableLink || isSelectingMode);
  const authorLabel = item.isAnonymous ? "Guest" : item.authorName || "Guest";
  const staleDays = getRequestStaleDays({
    createdAt: item.createdAt,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
    roadmapStatus: item.roadmapStatus,
  });
  const lowInteractionDays = getRequestLowInteractionDays({
    createdAt: item.createdAt,
    publishedAt: item.publishedAt,
    roadmapStatus: item.roadmapStatus,
    upvotes: item.upvotes,
    commentCount: item.commentCount,
  });
  const isSnoozed = isActivelySnoozed(item.snoozedUntil);
  const status = normalizeRoadmapStatus(item.roadmapStatus);
  const handleRowClick: React.MouseEventHandler<HTMLDivElement> =
    React.useCallback(
      (e) => {
        if (!isSelectingMode) return;
        e.preventDefault();
        e.stopPropagation();
        onToggle?.(!isSelectedMode, { shiftKey: e.shiftKey });
      },
      [isSelectingMode, isSelectedMode, onToggle],
    );
  const handleLinkClick: React.MouseEventHandler<HTMLAnchorElement> =
    React.useCallback(
      (e) => {
        if (!onOpen || !canPeek()) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onOpen(item.slug);
      },
      [onOpen, item.slug],
    );
  const rowClassName = getSelectableRowClassName(
    isSelectingMode,
    isSelectedMode,
    "row-highlight group/request relative flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 overflow-hidden px-4 py-2 sm:flex-nowrap sm:px-6 sm:py-1.5 lg:min-h-[42px] lg:px-10 lg:py-[5px] lg:before:inset-x-7 lg:before:inset-y-px lg:before:rounded-[10px]",
    cn(
      "hover:before:bg-muted/50 dark:hover:before:bg-white/[0.04]",
      isPeeked && "before:bg-muted/80 hover:before:bg-muted/80 dark:before:bg-white/[0.06] dark:hover:before:bg-white/[0.06]",
    ),
  );
  const actionsClassName = cn(
    "relative z-10 flex w-full basis-full shrink-0 items-center justify-end gap-2 pl-7 text-[10px] text-muted-foreground sm:w-auto sm:basis-auto sm:justify-start sm:pl-0 lg:gap-3",
    isSelectingMode && "pointer-events-none",
  );
  const publishedLabel = relativeTime(item.publishedAt ?? item.createdAt);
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

  return (
    <li
      className="list-none"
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
        className={rowClassName}
        onClick={handleRowClick}
      >
        {isLinkDisabled ? null : (
          <Link
            href={href}
            onClick={handleLinkClick}
            aria-current={isPeeked ? "true" : undefined}
            className="absolute inset-0 z-0"
            aria-label={displayTitle}
          />
        )}
        {isSelectingMode ? (
          <SelectionControl
            checked={isSelectedMode}
            label={isSelectedMode ? "Deselect post" : "Select post"}
            onCheckedChange={(v) => onToggle?.(v)}
            onClick={(e) => e.stopPropagation()}
          />
        ) : null}
        <StatusIcon
          status={status}
          className="size-4 shrink-0 text-foreground/80"
        />
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {isLinkDisabled ? (
            <span className="min-w-0 truncate text-sm font-medium leading-5 text-muted-foreground">
              {displayTitle}
            </span>
          ) : (
            // The row's link covers it for keyboards and readers.
            <Link
              href={href}
              onClick={handleLinkClick}
              tabIndex={-1}
              aria-hidden
              className={cn(
                "relative z-10 min-w-0 truncate text-sm font-medium leading-5",
                isSnoozed ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {displayTitle}
            </Link>
          )}
          {item.isPrivate ? (
            <span title="Team only" aria-label="Team only" className="inline-flex shrink-0">
              <WorkspaceMark slug={workspaceSlug} className="size-3.5" />
            </span>
          ) : null}
          {lowInteractionDays != null ? (
            <LowInteractionMark
              days={lowInteractionDays}
              className={cn(
                "relative z-10 appearance-none rounded-[7px] border-0 lg:h-[22px] lg:px-2 lg:text-xs lg:normal-case lg:tracking-normal",
                isSelectingMode && "pointer-events-none",
              )}
            />
          ) : null}
        </span>
        <div className={actionsClassName}>
          {staleDays != null ? (
            <StaleMark
              days={staleDays}
              className="hidden h-5 rounded-[0.375rem] bg-muted/70 px-1.5 text-[10px] font-medium tracking-normal text-amber-700 sm:inline-flex dark:bg-white/[0.055] dark:text-amber-400"
            />
          ) : null}
          <ReportIndicator count={item.reportCount || 0} />
          <SnoozeIndicator snoozedUntil={item.snoozedUntil} />
          {getActiveRequestFlags(item).map(
            ({ key, label, Icon, iconClass }) => (
              <span
                key={key}
                title={label}
                aria-label={label}
                className="inline-flex shrink-0"
              >
                <Icon className={cn("size-3.5", iconClass)} />
              </span>
            ),
          )}
          <RequestTagPills tags={item.tags} />
          <RequestEngagementChip
            postId={item.id}
            upvotes={item.upvotes}
            hasVoted={item.hasVoted}
            commentCount={item.commentCount}
          />
          {item.boardName?.trim() ? (
            <span className="hidden xl:inline-flex xl:min-w-[88px] xl:justify-end">
              <RequestBoardChip name={item.boardName} slug={item.boardSlug} />
            </span>
          ) : null}
          <span className="hidden w-12 text-right text-[10px] tabular-nums sm:inline lg:w-[52px] lg:text-xs">
            {publishedLabel}
          </span>
          <div className="relative">
            <Avatar className="size-6 bg-muted relative overflow-visible">
              <AvatarImage
                src={item.authorImage || randomAvatarUrl(item.id || item.slug)}
                alt={authorLabel}
              />
              <AvatarFallback>{getInitials(authorLabel)}</AvatarFallback>
              <RoleBadge
                role={item.role}
                isOwner={item.isOwner}
                isFeatul={item.isFeatul}
              />
            </Avatar>
          </div>
        </div>
      </RequestItemContextMenu>
    </li>
  );
}

export default React.memo(RequestItemBase);
