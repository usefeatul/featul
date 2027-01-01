"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import type { ChangelogEntryWithTags } from "@/app/workspaces/[slug]/changelog/data";
import { Clock, CrumbSeparatorIcon, Plus } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { notion, notionChip, tagColor, peekedRowClass, rowButtonClass } from "@/components/requests/page/notion";
import { RowLead, TableCheckbox, TableChip, gridLine, tableInset } from "@/components/requests/table";
import type { SelectionToggleMeta } from "@/components/selection/Row";
import { useInBrowser } from "@/hooks/useInBrowser";
import { canPeek } from "@/hooks/useRequestPeek";
import { CHANGELOG_GROUP_LABELS, changelogGroupOf, type ChangelogGroup } from "@/lib/changelog/view";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import { ChangelogItemContextMenu } from "../ChangelogItemContextMenu";
import { EntryCell, GROUP_COLOR } from "./columns";
import { LockedNewEntryRow, useChangelogEntryCap } from "./entry-cap";
import { PeekTip } from "@/components/requests/page/PeekTip";
import { FlagChip } from "@/components/requests/RequestItem";
import { getActiveChangelogFlags } from "@/components/global/flag-visuals";

const scheduleTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const publishDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

/** Times in the reader's own zone, so they are only written once in the browser. */
function EntryDate({ item, group }: { item: ChangelogEntryWithTags; group: ChangelogGroup }) {
  const timeLabel = useTimeLabel();
  const inBrowser = useInBrowser();
  const value = new Date(
    group === "published"
      ? (item.publishedAt ?? item.createdAt)
      : group === "scheduled"
        ? item.scheduledAt!
        : item.updatedAt,
  );
  return (
    <time
      dateTime={value.toISOString()}
      className={cn("truncate", group === "scheduled" ? "text-[#2383E2] dark:text-[#6FB2F5]" : notion.label)}
    >
      {!inBrowser
        ? ""
        : group === "scheduled"
          ? scheduleTime.format(value)
          : group === "published"
            ? publishDay.format(value)
            : timeLabel(value.toISOString())}
    </time>
  );
}

export function EntryStatusIcon({ group, className }: { group: ChangelogGroup; className?: string }) {
  if (group === "scheduled") return <Clock aria-hidden className={cn("text-[#5B97BD]", className)} />;
  if (group === "published") return <StatusIcon status="completed" className={className} />;
  return <StatusIcon status="pending" mono className={cn(notion.icon, className)} />;
}

export function EntryStatusChip({ group }: { group: ChangelogGroup }) {
  const color = notionChip[GROUP_COLOR[group]];
  const label = group === "draft" ? "Draft" : CHANGELOG_GROUP_LABELS[group];
  return (
    <span className={cn("inline-flex h-5 min-w-0 items-center gap-1.5 rounded-full px-2 text-xs whitespace-nowrap", color.chip)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", color.dot)} />
      <span className="truncate">{label}</span>
    </span>
  );
}

type ChangelogRowProps = {
  item: ChangelogEntryWithTags;
  workspaceSlug: string;
  selectionIndex: number;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void;
  onStartSelecting: () => void;
  onOpen: (entryId: string) => void;
  isPeeked: boolean;
  isFirst: boolean;
};

function ChangelogRowBase({
  item,
  workspaceSlug,
  selectionIndex,
  isSelecting,
  isSelected,
  onToggle,
  onStartSelecting,
  onOpen,
  isPeeked,
  isFirst,
}: ChangelogRowProps) {
  const href = `/workspaces/${workspaceSlug}/changelog/${item.id}/edit`;
  const title = item.title || "Untitled";
  const group = changelogGroupOf(item);
  const isSelectingMode = Boolean(isSelecting);
  const isSelectedMode = Boolean(isSelected);
  const authorName = item.authorName || "Guest";
  const linked = item.relatedPostIds?.length ?? 0;
  const tags = item.tags;
  const shownTags = tags.slice(0, 2);
  const flags = getActiveChangelogFlags(item);

  // A click opens the side peek; once rows are picked, shift or ⌘ click adds to them.
  const openPeek = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSelectingMode && (event.shiftKey || event.metaKey || event.ctrlKey || !canPeek())) {
      event.preventDefault();
      onToggle?.(!isSelectedMode, { shiftKey: event.shiftKey });
      return;
    }
    if (!canPeek()) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(item.id);
  };

  const check = (checked: boolean, meta?: SelectionToggleMeta) => {
    if (!isSelectingMode) onStartSelecting();
    onToggle?.(checked, meta);
  };

  return (
    <li className="list-none" data-request-select-index={isSelectingMode ? selectionIndex : undefined}>
      <ChangelogItemContextMenu
        item={item}
        workspaceSlug={workspaceSlug}
        className={cn("group/entry group/row relative flex h-(--table-row) text-sm", tableInset, notion.font, notion.text, isSelectingMode && "select-none")}
      >
        <div
          className={cn(
            "relative flex min-w-0 flex-1 border-b",
            isFirst && "border-t",
            gridLine,
            isSelectedMode
              ? "bg-[#2383E2]/[0.07] dark:bg-[#2383E2]/[0.14]"
              : isPeeked
                ? peekedRowClass
                : "group-hover/entry:bg-[#37352F]/[0.025] dark:group-hover/entry:bg-white/[0.025]",
          )}
        >
          <Link
            href={href}
            onClick={openPeek}
            aria-current={isPeeked ? "true" : undefined}
            aria-label={title}
            className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2383E2]"
          />
          <EntryCell column="entry" className="@container/title gap-2">
            <RowLead
              selecting={isSelectingMode}
              icon={
                <span title={CHANGELOG_GROUP_LABELS[group]} className="inline-flex shrink-0">
                  <EntryStatusIcon group={group} className="size-3.5" />
                </span>
              }
              checkbox={
                <TableCheckbox
                  checked={isSelectedMode}
                  label={isSelectedMode ? "Deselect entry" : "Select entry"}
                  onCheckedChange={check}
                  className={cn(!isSelectingMode && "opacity-0 group-hover/entry:opacity-100 focus-visible:opacity-100")}
                />
              }
            />
            <span className="min-w-0 shrink truncate font-medium">{title}</span>
            {flags.length ? (
              <span className="flex shrink-0 items-center gap-1">
                {flags.map((flag) => (
                  <FlagChip key={flag.key} flag={flag} count={flags.length} href={href} onClick={openPeek} />
                ))}
              </span>
            ) : null}
            {item.sourceProvider ? (
              <TableChip className={cn(notionChip.gray.chip, "shrink-0 capitalize")} title={`Imported from ${item.sourceProvider}`}>
                {item.sourceProvider}
              </TableChip>
            ) : null}
            <PeekTip>
              <Link
                href={href}
                onClick={openPeek}
                tabIndex={-1}
                aria-hidden
                className={cn(
                  rowButtonClass,
                  "group-hover/entry:flex",
                  notion.label,
                )}
              >
                <SidePeekIcon className="size-3" />
                OPEN
              </Link>
            </PeekTip>
          </EntryCell>
          <EntryCell column="status">
            <EntryStatusChip group={group} />
          </EntryCell>
          <EntryCell column="tags" className="gap-1 overflow-hidden">
            {shownTags.map((tag) => (
              <TableChip key={tag.id} className={notionChip[tagColor(tag.slug || tag.name)].chip} title={tag.name}>
                <span className="truncate">{tag.name}</span>
              </TableChip>
            ))}
            {tags.length > shownTags.length ? (
              <span className={cn("shrink-0 text-xs tabular-nums", notion.faint)} title={tags.map((tag) => tag.name).join(", ")}>
                +{tags.length - shownTags.length}
              </span>
            ) : null}
          </EntryCell>
          <EntryCell column="linked" className="tabular-nums">
            <span className={cn(linked === 0 && notion.placeholder)} title={`${linked} linked request${linked === 1 ? "" : "s"}`}>
              {linked}
            </span>
          </EntryCell>
          <EntryCell column="author" className="gap-2">
            <Avatar className="relative size-5 shrink-0 bg-muted">
              <AvatarImage src={item.authorImage || randomAvatarUrl(item.authorId)} alt="" />
              <AvatarFallback className="text-[9px]">{getInitials(authorName)}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 truncate">{authorName}</span>
          </EntryCell>
          <EntryCell column="date" last>
            <EntryDate item={item} group={group} />
          </EntryCell>
        </div>
      </ChangelogItemContextMenu>
    </li>
  );
}

export const ChangelogRow = React.memo(ChangelogRowBase);

/** Opens one group of the table: a toggle, the status as a pill, and its count. */
export function EntryGroupHeader({
  group,
  count,
  collapsed,
  onToggle,
}: {
  group: ChangelogGroup;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const label = CHANGELOG_GROUP_LABELS[group];
  const color = notionChip[GROUP_COLOR[group]];
  return (
    <li className={cn("flex h-11 list-none items-end pb-1.5", tableInset, notion.font)}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <ActionTooltip label={`${collapsed ? "Show" : "Hide"} ${label.toLowerCase()}`}>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Show" : "Hide"} ${label.toLowerCase()}`}
            className={cn("-ml-1 flex size-6 cursor-pointer items-center justify-center rounded-[5px]", notion.hover, notion.icon)}
          >
            <CrumbSeparatorIcon className={cn("size-3 transition-transform", !collapsed && "rotate-90")} />
          </button>
        </ActionTooltip>
        <h2 className="m-0 flex items-center gap-2 text-sm">
          <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 font-medium", color.chip)}>
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", color.dot)} />
            {label}
          </span>
          <span className={cn("tabular-nums", notion.faint)}>{count}</span>
        </h2>
      </div>
    </li>
  );
}

/** The last line of the drafts group. */
export function NewEntryRow({ workspaceSlug }: { workspaceSlug: string }) {
  const cap = useChangelogEntryCap(workspaceSlug);
  const rowClass = cn(
    "flex min-w-0 flex-1 items-center gap-2 border-b px-2 text-sm hover:bg-[#37352F]/[0.03] dark:hover:bg-white/[0.03]",
    gridLine,
    notion.faint,
  );
  const label = (
    <>
      <Plus aria-hidden className="size-3.5" />
      New entry
    </>
  );
  return (
    <li className={cn("flex h-[34px] list-none", tableInset, notion.font)}>
      {cap.full ? (
        <LockedNewEntryRow
          workspaceSlug={workspaceSlug}
          count={cap.count}
          limit={cap.limit}
          className={cn(rowClass, "cursor-pointer text-left")}
        >
          {label}
        </LockedNewEntryRow>
      ) : (
        <Link href={`/workspaces/${workspaceSlug}/changelog/new`} className={rowClass}>
          {label}
        </Link>
      )}
    </li>
  );
}
