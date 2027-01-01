"use client";

import PeekDoor from "@/components/global/PeekDoor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { CaretDownIcon, ShieldIcon } from "@/components/global/icons";
import { BulkBar } from "@/components/requests/BulkBar";
import { notion } from "@/components/requests/page/notion";
import { useRequestDragSelection } from "@/hooks/useRequestDragSelection";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { useSelectableList } from "@/hooks/useSelectableList";
import {
  MEMBER_GROUPS,
  memberGroupOf,
  memberPosition,
  orderMembers,
  visibleInvites,
  type MemberGroup,
} from "@/lib/member/view";
import { setSelecting } from "@/lib/selection/store";
import type { Role } from "@/types/team";
import { InviteDialog } from "./InviteDialog";
import MemberPeek from "./MemberPeek";
import { InviteByEmailRow, InviteRow, MemberGroupHeader, MemberRow, MemberTableHeader } from "./MemberRows";
import { LockedInviteByEmailRow, useSeats } from "./seats";
import { RoleItems } from "./RoleMenu";
import { canChange, useDirectory, useMemberActions, useMemberCounts, useMemberViewState } from "./use-members";

/** The workspace's people as a table grouped by role, with one of them open beside it. */
export default function MembersTable({ workspaceSlug }: { workspaceSlug: string }) {
  const { members, invites, meId, canManage, isPending: isLoading } = useDirectory(workspaceSlug);
  const counts = useMemberCounts(workspaceSlug);
  const { view, setView } = useMemberViewState();
  const actions = useMemberActions(workspaceSlug);
  const { peekSlug: peekId, openPeek, closePeek } = useRequestPeek();

  const ordered = useMemo(() => orderMembers(members, view, counts), [members, view, counts]);
  const shownInvites = visibleInvites(invites, view);
  const pickable = useMemo(
    () => ordered.filter((member) => canChange(member, meId, canManage)).map((member) => member.userId),
    [ordered, meId, canManage],
  );

  const [collapsed, setCollapsed] = useState<ReadonlySet<MemberGroup>>(() => new Set());
  const toggleGroup = (group: MemberGroup) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });

  const [invite, setInvite] = useState<{ role: Role | null; open: boolean }>({ role: null, open: false });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const listKey = `members-${workspaceSlug}`;
  const selection = useSelectableList({
    listKey,
    itemIds: pickable,
    isPending: actions.isPending,
    confirmOpen,
    setConfirmOpen,
  });
  const startSelecting = useCallback(() => setSelecting(listKey, true), [listKey]);
  // Unticking the last picked row ends selecting, as in Notion.
  const pickedBefore = useRef(selection.selectedCount);
  const { isSelectingForRender, selectedCount, exitSelection } = selection;
  useEffect(() => {
    if (isSelectingForRender && selectedCount === 0 && pickedBefore.current > 0) exitSelection();
    pickedBefore.current = selectedCount;
  }, [isSelectingForRender, selectedCount, exitSelection]);
  const dragSelection = useRequestDragSelection({
    enabled: isSelectingForRender && !actions.isPending && !confirmOpen,
    selectedIds: selection.selectedIdsSet,
    itemIds: pickable,
    setRangeSelected: selection.setRangeSelected,
  });
  const picked = pickable.filter((id) => selection.selectedIdsSet.has(id));

  const href = (userId: string) => {
    const query = new URLSearchParams();
    if (view.group) query.set("role", view.group);
    if (view.sort !== "joined") query.set("sort", view.sort);
    const suffix = query.toString();
    return `/workspaces/${workspaceSlug}/members/${userId}${suffix ? `?${suffix}` : ""}`;
  };

  const peekIndex = peekId ? ordered.findIndex((member) => member.userId === peekId) : -1;

  const groupCount = (group: MemberGroup) =>
    group === "invited" ? shownInvites.length : ordered.filter((member) => memberGroupOf(member) === group).length;

  const nothing = ordered.length === 0 && shownInvites.length === 0;
  // On the free plan with every seat taken, inviting is a plan change.
  const seatsFull = useSeats(workspaceSlug).full;

  return (
    <>
      <ul className="m-0 min-w-0 list-none p-0 pb-2" {...dragSelection}>
        <MemberTableHeader
          selectable={pickable.length > 0}
          isSelecting={isSelectingForRender}
          allSelected={selection.allSelected}
          onToggleAll={() => {
            if (!isSelectingForRender) startSelecting();
            selection.toggleAll();
          }}
        />
        {MEMBER_GROUPS.map((group) => {
          const count = groupCount(group);
          if (count === 0) return null;
          const isCollapsed = collapsed.has(group);
          return (
            <React.Fragment key={group}>
              <MemberGroupHeader group={group} count={count} collapsed={isCollapsed} onToggle={() => toggleGroup(group)} />
              {isCollapsed
                ? null
                : group === "invited"
                  ? shownInvites.map((item, index) => (
                      <InviteRow
                        key={item.id}
                        invite={item}
                        canManage={canManage}
                        isPending={actions.isPending}
                        isFirst={index === 0}
                        onResend={() => void actions.resendInvite(item)}
                        onRevoke={() => void actions.revokeInvite(item)}
                      />
                    ))
                  : ordered
                      .filter((member) => memberGroupOf(member) === group)
                      .map((member, index) => {
                        const at = pickable.indexOf(member.userId);
                        return (
                          <MemberRow
                            key={member.userId}
                            member={member}
                            counts={counts[member.userId]}
                            href={href(member.userId)}
                            isMe={member.userId === meId}
                            isPeeked={member.userId === peekId}
                            isFirst={index === 0}
                            onOpen={openPeek}
                            selection={
                              at >= 0
                                ? { index: at, onStartSelecting: startSelecting, ...selection.getItemSelectionProps(member.userId, at) }
                                : undefined
                            }
                          />
                        );
                      })}
            </React.Fragment>
          );
        })}
        {canManage && !nothing ? (
          seatsFull ? (
            <LockedInviteByEmailRow workspaceSlug={workspaceSlug} />
          ) : (
            <InviteByEmailRow onClick={() => setInvite({ role: "member", open: true })} />
          )
        ) : null}
      </ul>

      {nothing && !isLoading ? (
        <div className={cn("flex flex-col items-center gap-2 py-16 text-sm", notion.font, notion.label)}>
          <p>Nobody matches this filter.</p>
          <button type="button" onClick={() => setView({ role: null })} className="cursor-pointer text-[#2383E2]">
            Clear filter
          </button>
        </div>
      ) : null}

      {isSelectingForRender ? (
        <BulkBar
          selectedCount={picked.length}
          isPending={actions.isPending}
          onDelete={() => setConfirmOpen(true)}
          onExit={exitSelection}
          deleteLabel="Remove"
          pendingLabel="Removing…"
        >
          <Popover open={roleOpen} onOpenChange={setRoleOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={actions.isPending}
                className={cn("flex h-7 cursor-pointer items-center gap-1.5 rounded-[5px] px-2 text-[13px]", notion.text, notion.hover)}
              >
                <ShieldIcon aria-hidden className="size-3.5" size={14} />
                Change role
                <CaretDownIcon aria-hidden className="size-2.5 opacity-60" size={10} />
              </button>
            </PopoverTrigger>
            <PopoverContent list align="center" side="top" className="min-w-0 w-fit">
              <RoleItems
                onPick={(role) => {
                  setRoleOpen(false);
                  void actions.changeRole(picked, role).then((ok) => ok && exitSelection());
                }}
              />
            </PopoverContent>
          </Popover>
        </BulkBar>
      ) : null}

      <DestructiveConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        isPending={actions.isPending}
        title={picked.length === 1 ? "Remove this member?" : `Remove ${picked.length} members?`}
        description="They lose access to this workspace. Their requests and comments stay."
        confirmLabel="Remove"
        pendingLabel="Removing..."
        onConfirm={() =>
          void actions.remove(picked).then((ok) => {
            if (!ok) return;
            setConfirmOpen(false);
            exitSelection();
          })
        }
      />

      <InviteDialog
        slug={workspaceSlug}
        role={invite.role}
        open={invite.open}
        onOpenChange={(open) => setInvite((current) => ({ ...current, open }))}
      />

      <PeekDoor>
      {peekId ? (
        <MemberPeek
          workspaceSlug={workspaceSlug}
          userId={peekId}
          position={peekIndex >= 0 ? memberPosition(ordered, peekIndex) : undefined}
          prevId={peekIndex > 0 ? ordered[peekIndex - 1]?.userId : undefined}
          nextId={peekIndex >= 0 ? ordered[peekIndex + 1]?.userId : undefined}
          fullHref={href(peekId)}
          onOpen={openPeek}
          onClose={closePeek}
        />
      ) : null}
      </PeekDoor>
    </>
  );
}
