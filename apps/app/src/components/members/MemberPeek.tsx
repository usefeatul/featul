"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DownIcon, ExpandIcon, UpIcon } from "@/components/requests/page/icons";
import { notion, peekBodyClass } from "@/components/requests/page/notion";
import { peekColumn } from "@/components/global/peek/blocks";
import { MemberActivity } from "./MemberActivity";
import { MemberMenu } from "./MemberMenu";
import MemberProfile, { useMemberStats } from "./MemberProfile";
import { canChange, useDirectory, useMemberActions } from "./use-members";

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(
    el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable),
  );
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(
    document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'),
  );
}

type MemberPeekProps = {
  workspaceSlug: string;
  userId: string;
  /** "1 of 3 in Members" */
  position?: string;
  prevId?: string;
  nextId?: string;
  fullHref: string;
  onOpen: (userId: string) => void;
  onClose: () => void;
};

/** A member opened in a panel on the right, with the table still in view. */
export default function MemberPeek({ workspaceSlug, userId, position, prevId, nextId, fullHref, onOpen, onClose }: MemberPeekProps) {
  const { members, meId, canManage, isPending } = useDirectory(workspaceSlug);
  const actions = useMemberActions(workspaceSlug);
  const member = members.find((item) => item.userId === userId);
  const { stats, topPosts, loaded } = useMemberStats(workspaceSlug, userId);
  const editable = member ? canChange(member, meId, canManage) : false;

  const keys = useRef({ prevId, nextId, onOpen, onClose });
  keys.current = { prevId, nextId, onOpen, onClose };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { prevId, nextId, onOpen, onClose } = keys.current;
      if (event.key === "Escape") onClose();
      else if (event.key === "z" && prevId) onOpen(prevId);
      else if (event.key === "x" && nextId) onOpen(nextId);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <aside aria-label="Member" className={peekBodyClass}>
      <div className={cn("flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4", notion.font)}>
        <BarTip label="Close" shortcut="Esc">
          <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
            <ClosePeekIcon />
          </button>
        </BarTip>
        <BarTip label="Open as full page">
          <Link href={fullHref} aria-label="Open as full page" className={barButtonClass}>
            <ExpandIcon />
          </Link>
        </BarTip>
        <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
        <BarTip label="Previous member" shortcut="Z">
          <button type="button" aria-label="Previous member" disabled={!prevId} onClick={() => prevId && onOpen(prevId)} className={barButtonClass}>
            <UpIcon />
          </button>
        </BarTip>
        <BarTip label="Next member" shortcut="X">
          <button type="button" aria-label="Next member" disabled={!nextId} onClick={() => nextId && onOpen(nextId)} className={barButtonClass}>
            <DownIcon />
          </button>
        </BarTip>
        {position ? <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>{position}</span> : null}
        <div className="flex-1" />
        {member ? (
          <MemberMenu
            member={member}
            isPending={actions.isPending}
            onRemove={
              editable
                ? () =>
                    actions.remove([member.userId]).then((ok) => {
                      if (ok) onClose();
                      return ok;
                    })
                : undefined
            }
          />
        ) : null}
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", notion.font)}>
        <div className={cn(peekColumn, "pt-3 pb-20")}>
        {member ? (
          <React.Fragment key={member.userId}>
            <MemberProfile
              workspaceSlug={workspaceSlug}
              member={member}
              stats={stats}
              topPosts={topPosts}
              statsLoaded={loaded}
              onRoleChange={editable ? (role) => void actions.changeRole([member.userId], role) : undefined}
            />
            <MemberActivity workspaceSlug={workspaceSlug} userId={member.userId} fullHref={fullHref} />
          </React.Fragment>
        ) : isPending ? null : (
          <p className={cn("m-0 pt-12 text-sm", notion.label)}>This person is no longer a member of the workspace.</p>
        )}
        </div>
      </div>
    </aside>
  );
}
