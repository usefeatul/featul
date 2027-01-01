"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { CalendarDays, CrumbSeparatorIcon, MailIcon, MemberIcon, Plus, ShieldIcon, Trash2 } from "@/components/global/icons";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip, type NotionColor, peekedRowClass, rowButtonClass } from "@/components/requests/page/notion";
import { RowLead, TableCheckbox, gridLine, tableInset } from "@/components/requests/table";
import type { SelectionToggleMeta } from "@/components/selection/Row";
import { useInBrowser } from "@/hooks/useInBrowser";
import { canPeek } from "@/hooks/useRequestPeek";
import { MEMBER_GROUP_LABELS, memberName, type MemberGroup } from "@/lib/member/view";
import type { MemberStats } from "@/lib/team";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import type { Invite, Member } from "@/types/team";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import { RoleChip } from "./RoleMenu";
import { PeekTip } from "@/components/requests/page/PeekTip";

const MEMBER_COLUMNS = {
  name: "min-w-0 flex-1",
  role: "peek-end flex w-[100px] shrink-0 sm:w-[120px]",
  email: "peek-fold hidden w-[230px] shrink-0 lg:flex",
  requests: "peek-fold hidden w-[92px] shrink-0 justify-end md:flex",
  comments: "peek-fold hidden w-[100px] shrink-0 justify-end xl:flex",
  upvotes: "peek-fold hidden w-[88px] shrink-0 justify-end xl:flex",
  joined: "peek-fold hidden w-[154px] shrink-0 sm:flex",
} as const;

function Cell({
  column,
  last = false,
  className,
  children,
}: {
  column: keyof typeof MEMBER_COLUMNS;
  last?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 self-stretch px-2", MEMBER_COLUMNS[column], !last && cn("border-r", gridLine), className)}>
      {children}
    </div>
  );
}

const HEADINGS = [
  { column: "name", label: "Name", Icon: MemberIcon },
  { column: "role", label: "Role", Icon: ShieldIcon },
  { column: "email", label: "Email", Icon: MailIcon },
  { column: "requests", label: "Requests" },
  { column: "comments", label: "Comments" },
  { column: "upvotes", label: "Upvotes" },
  { column: "joined", label: "Joined", Icon: CalendarDays },
] as const;

export function MemberTableHeader({
  selectable,
  isSelecting,
  allSelected,
  onToggleAll,
}: {
  selectable: boolean;
  isSelecting: boolean;
  allSelected: boolean;
  onToggleAll: () => void;
}) {
  return (
    <li className={cn("group/head group/row sticky top-0 z-20 flex h-[34px] list-none bg-background text-[13px]", tableInset, notion.font, notion.label)}>
      <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
        {HEADINGS.map((heading) => (
          <Cell
            key={heading.column}
            column={heading.column}
            last
            className={cn(["requests", "comments", "upvotes"].includes(heading.column) && "justify-end")}
          >
            {"Icon" in heading ? (
              <RowLead
                selecting={isSelecting}
                icon={<heading.Icon aria-hidden className={cn("size-3.5 shrink-0", notion.icon)} size={14} />}
                checkbox={
                  heading.column === "name" && selectable ? (
                    <TableCheckbox
                      checked={allSelected}
                      label={allSelected ? "Clear selection" : "Select all members"}
                      onCheckedChange={onToggleAll}
                      className={cn(!isSelecting && "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100")}
                    />
                  ) : undefined
                }
              />
            ) : null}
            <span className="truncate">{heading.label}</span>
          </Cell>
        ))}
      </div>
    </li>
  );
}

const rowClass = cn("flex h-(--table-row) text-sm", tableInset, notion.font, notion.text);
const rowHover = "group-hover/member:bg-[#37352F]/[0.025] dark:group-hover/member:bg-white/[0.025]";

function Count({ value }: { value: number }) {
  return <span className={cn("tabular-nums", value === 0 && notion.placeholder)}>{value}</span>;
}

type MemberRowProps = {
  member: Member;
  counts?: MemberStats;
  href: string;
  isMe: boolean;
  /** Left out for rows that can't be picked: the owner, yourself, or without the rights. */
  selection?: {
    index: number;
    isSelecting?: boolean;
    isSelected?: boolean;
    onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void;
    onStartSelecting: () => void;
  };
  isPeeked: boolean;
  isFirst: boolean;
  onOpen: (userId: string) => void;
};

export function MemberRow({ member, counts, href, isMe, selection, isPeeked, isFirst, onOpen }: MemberRowProps) {
  const name = memberName(member);
  const isSelecting = Boolean(selection?.isSelecting);
  const isSelected = Boolean(selection?.isSelected);

  // A click opens the side peek; once rows are picked, shift or ⌘ click adds to them.
  const openPeek = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSelecting && selection && (event.shiftKey || event.metaKey || event.ctrlKey || !canPeek())) {
      event.preventDefault();
      selection.onToggle?.(!isSelected, { shiftKey: event.shiftKey });
      return;
    }
    if (!canPeek()) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(member.userId);
  };

  return (
    <li className="list-none" data-request-select-index={isSelecting ? selection?.index : undefined}>
      <div className={cn("group/member group/row relative", rowClass, isSelecting && "select-none")}>
        <div
          className={cn(
            "relative flex min-w-0 flex-1 border-b",
            isFirst && "border-t",
            gridLine,
            isSelected
              ? "bg-[#2383E2]/[0.07] dark:bg-[#2383E2]/[0.14]"
              : isPeeked
                ? peekedRowClass
                : rowHover,
          )}
        >
          <Link
            href={href}
            onClick={openPeek}
            aria-current={isPeeked ? "true" : undefined}
            aria-label={name}
            className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2383E2]"
          />
          <Cell column="name" className="gap-2">
            <RowLead
              selecting={isSelecting}
              icon={
                <Avatar className="size-[22px] shrink-0 bg-muted">
                  <AvatarImage src={member.image || randomAvatarUrl(member.userId)} alt="" />
                  <AvatarFallback className="text-[9px]">{getInitials(name)}</AvatarFallback>
                </Avatar>
              }
              checkbox={
                selection ? (
                  <TableCheckbox
                    checked={isSelected}
                    label={isSelected ? `Deselect ${name}` : `Select ${name}`}
                    onCheckedChange={(checked, meta) => {
                      if (!isSelecting) selection.onStartSelecting();
                      selection.onToggle?.(checked, meta);
                    }}
                    className={cn(!isSelecting && "opacity-0 group-hover/member:opacity-100 focus-visible:opacity-100")}
                  />
                ) : undefined
              }
            />
            <span className="min-w-0 truncate font-medium">{name}</span>
            {isMe ? <span className={cn("shrink-0 text-xs", notion.faint)}>You</span> : null}
            <PeekTip>
              <Link
                href={href}
                onClick={openPeek}
                tabIndex={-1}
                aria-hidden
                className={cn(
                  rowButtonClass,
                  "group-hover/member:flex",
                  notion.label,
                )}
              >
                <SidePeekIcon className="size-3" />
                OPEN
              </Link>
            </PeekTip>
          </Cell>
          <Cell column="role">
            <RoleChip role={member.role} isOwner={member.isOwner} />
          </Cell>
          <Cell column="email">
            <span className={cn("truncate", notion.label)}>{member.email}</span>
          </Cell>
          <Cell column="requests">
            <Count value={counts?.posts ?? 0} />
          </Cell>
          <Cell column="comments">
            <Count value={counts?.comments ?? 0} />
          </Cell>
          <Cell column="upvotes">
            <Count value={counts?.upvotes ?? 0} />
          </Cell>
          <Cell column="joined" last>
            <span className={cn("truncate", notion.label)}>
              {member.joinedAt ? longDate.format(new Date(member.joinedAt)) : ""}
            </span>
          </Cell>
        </div>
      </div>
    </li>
  );
}

/** Someone invited who hasn't joined yet. */
export function InviteRow({
  invite,
  canManage,
  isPending,
  isFirst,
  onResend,
  onRevoke,
}: {
  invite: Invite;
  canManage: boolean;
  isPending: boolean;
  isFirst: boolean;
  onResend: () => void;
  onRevoke: () => void;
}) {
  const timeLabel = useTimeLabel();
  // "2d ago" depends on the reader's clock.
  const inBrowser = useInBrowser();
  const sent = inBrowser ? `Invited ${timeLabel(new Date(invite.createdAt).toISOString())}` : "Invited";
  const dash = <span className={notion.placeholder}>–</span>;
  return (
    <li className="list-none">
      <div className={cn("group/member", rowClass)}>
        <div className={cn("relative flex min-w-0 flex-1 border-b", isFirst && "border-t", gridLine, rowHover)}>
          <Cell column="name" className="gap-2">
            <span aria-hidden className={cn("flex size-[22px] shrink-0 items-center justify-center rounded-[11px]! border border-dashed border-current text-[10px]", notion.faint)}>
              ?
            </span>
            <span className="min-w-0 truncate" title={sent}>{invite.email}</span>
            {canManage ? (
              <button
                type="button"
                disabled={isPending}
                onClick={onRevoke}
                className={cn(rowButtonClass, "text-[#C4554D] group-hover/member:flex dark:text-[#E16F64]")}
              >
                <Trash2 aria-hidden className="size-3" />
                REVOKE
              </button>
            ) : null}
          </Cell>
          <Cell column="role">
            <RoleChip role={invite.role} />
          </Cell>
          <Cell column="email">
            <span className={cn("truncate", notion.label)}>{sent}</span>
          </Cell>
          <Cell column="requests">{dash}</Cell>
          <Cell column="comments">{dash}</Cell>
          <Cell column="upvotes">{dash}</Cell>
          <Cell column="joined" last>
            {canManage ? (
              <button type="button" disabled={isPending} onClick={onResend} className="cursor-pointer truncate text-[#2383E2] disabled:opacity-50 dark:text-[#6FB2F5]">
                Resend invite
              </button>
            ) : (
              dash
            )}
          </Cell>
        </div>
      </div>
    </li>
  );
}

const GROUP_COLOR: Record<MemberGroup, NotionColor> = {
  admin: "blue",
  member: "gray",
  viewer: "brown",
  invited: "yellow",
};

export function MemberGroupHeader({
  group,
  count,
  collapsed,
  onToggle,
}: {
  group: MemberGroup;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const label = MEMBER_GROUP_LABELS[group];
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

export function InviteByEmailRow({ onClick }: { onClick: () => void }) {
  return (
    <li className={cn("flex h-[34px] list-none", tableInset, notion.font)}>
      <button
        type="button"
        onClick={onClick}
        className={cn("flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-b px-2 text-sm hover:bg-[#37352F]/[0.03] dark:hover:bg-white/[0.03]", gridLine, notion.faint)}
      >
        <Plus aria-hidden className="size-3.5" />
        Invite by email
      </button>
    </li>
  );
}
