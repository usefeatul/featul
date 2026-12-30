"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CaretDownIcon } from "@/components/global/icons";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DownIcon, ExpandIcon, UpIcon } from "@/components/requests/page/icons";
import { notion, peekPanelClass } from "@/components/requests/page/notion";
import { CATEGORY_FILTERS } from "@/components/team/activity/utils";
import { useMemberActivityQuery } from "@/components/team/useMemberActivityQuery";
import { ActivityEmpty } from "./ActivityEmpty";
import ActivityFeed from "./ActivityFeed";
import { ActivityHeatmap, useActivityDays } from "./ActivityHeatmap";
import { MemberMenu } from "./MemberMenu";
import MemberProfile, { sectionTitle, useMemberStats } from "./MemberProfile";
import { canChange, useDirectory, useMemberActions } from "./use-members";

/** How much of the activity the peek shows before sending you to the page. */
const PEEK_ROWS = 10;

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

function RecentActivity({ workspaceSlug, userId, fullHref }: { workspaceSlug: string; userId: string; fullHref: string }) {
  const [open, setOpen] = useState(false);
  const { items, categoryFilter, setCategoryFilter, hasNextPage, isPending } = useMemberActivityQuery({
    slug: workspaceSlug,
    userId,
  });
  const dayTotals = useActivityDays(workspaceSlug, userId);
  const current = CATEGORY_FILTERS.find((filter) => filter.id === categoryFilter)?.label ?? "All";
  const more = hasNextPage || items.length > PEEK_ROWS;

  return (
    <section className="pt-6">
      <ActivityHeatmap workspaceSlug={workspaceSlug} userId={userId} />
      <div className="flex h-7 items-center">
        <h2 className={sectionTitle}>Recent</h2>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Showing ${current}. Change`}
              className={cn("ml-auto flex h-6 cursor-pointer items-center gap-1.5 rounded-[5px] px-1.5 text-[13px]", notion.label, notion.hover)}
            >
              {current}
              <CaretDownIcon aria-hidden className="size-2.5" size={10} />
            </button>
          </PopoverTrigger>
          <PopoverContent list align="end" className="min-w-0 w-fit">
            <PopoverList>
              {CATEGORY_FILTERS.map((filter) => (
                <PopoverListItem
                  key={filter.id}
                  role="menuitemradio"
                  aria-checked={filter.id === categoryFilter}
                  onClick={() => {
                    setCategoryFilter(filter.id);
                    setOpen(false);
                  }}
                >
                  <span className="text-sm">{filter.label}</span>
                  {filter.id === categoryFilter ? <span className="ml-auto text-xs">✓</span> : null}
                </PopoverListItem>
              ))}
            </PopoverList>
          </PopoverContent>
        </Popover>
      </div>
      <ActivityFeed
        items={items.slice(0, PEEK_ROWS)}
        workspaceSlug={workspaceSlug}
        dayTotals={categoryFilter === "all" ? dayTotals : null}
        hasMore={more}
        compact
      />
      {!isPending && items.length === 0 ? <ActivityEmpty category={categoryFilter} className="py-10" /> : null}
      {more ? (
        <Link href={fullHref} className="mt-4 inline-block text-sm text-[#2383E2] dark:text-[#6FB2F5]">
          See all activity
        </Link>
      ) : null}
    </section>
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
    <aside aria-label="Member" className={peekPanelClass}>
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
      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-4 pb-10 sm:px-14", notion.font)}>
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
            <RecentActivity workspaceSlug={workspaceSlug} userId={member.userId} fullHref={fullHref} />
          </React.Fragment>
        ) : isPending ? null : (
          <p className={cn("m-0 pt-12 text-sm", notion.label)}>This person is no longer a member of the workspace.</p>
        )}
      </div>
    </aside>
  );
}
