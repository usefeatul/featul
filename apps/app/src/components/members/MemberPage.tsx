"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { BackButton } from "@/components/global/BackButton";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { DownIcon, SidePeekIcon, UpIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { memberName, orderMembers, parseMemberView } from "@/lib/member/view";
import type { MemberStats, MemberTopPost } from "@/lib/team";
import type { PaginatedActivity } from "@/types/activity";
import { peekColumn } from "@/components/global/peek/blocks";
import { MemberActivity } from "./MemberActivity";
import { MemberMenu } from "./MemberMenu";
import MemberProfile, { useMemberStats } from "./MemberProfile";
import { canChange, useDirectory, useMemberActions, useMemberCounts } from "./use-members";

type MemberPageProps = {
  workspaceSlug: string;
  userId: string;
  initialStats: { stats: MemberStats; topPosts: MemberTopPost[] };
  initialActivity: PaginatedActivity;
};

/** A member as a page of their own, laid out as in the side peek, with everything they have done. */
export default function MemberPage({ workspaceSlug, userId, initialStats, initialActivity }: MemberPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { members, meId, canManage, isPending } = useDirectory(workspaceSlug);
  const counts = useMemberCounts(workspaceSlug);
  const actions = useMemberActions(workspaceSlug);
  const { stats, topPosts, loaded } = useMemberStats(workspaceSlug, userId, initialStats);
  const member = members.find((item) => item.userId === userId);
  const name = member ? memberName(member) : undefined;

  // Stepping follows the order of the table you came from.
  const ordered = orderMembers(members, parseMemberView(Object.fromEntries(searchParams)), counts);
  const index = ordered.findIndex((item) => item.userId === userId);
  const query = searchParams.toString();
  const suffix = query ? `?${query}` : "";
  const base = `/workspaces/${workspaceSlug}/members`;
  const prevHref = index > 0 ? `${base}/${ordered[index - 1]!.userId}${suffix}` : undefined;
  const nextHref = index >= 0 && ordered[index + 1] ? `${base}/${ordered[index + 1]!.userId}${suffix}` : undefined;
  const peekParams = new URLSearchParams(query);
  peekParams.set(REQUEST_PEEK_PARAM, userId);
  const editable = member ? canChange(member, meId, canManage) : false;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable)) return;
      if (event.key === "z" && prevHref) router.push(prevHref);
      else if (event.key === "x" && nextHref) router.push(nextHref);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, prevHref, nextHref]);

  const step = (href: string | undefined, label: string, icon: React.ReactNode) =>
    href ? (
      <BarTip label={label}>
        <Link href={href} aria-label={label} className={barButtonClass}>{icon}</Link>
      </BarTip>
    ) : (
      // A disabled button takes no pointer, so the span carries the tooltip.
      <BarTip label={`No ${label.toLowerCase()}`}>
        <span className="inline-flex" tabIndex={0}>
          <button type="button" aria-label={label} disabled className={barButtonClass}>{icon}</button>
        </span>
      </BarTip>
    );

  return (
    <section
      data-member-detail
      className="relative -mx-4 flex h-[calc(100dvh-var(--workspace-mobile-nav-height))] min-w-0 flex-col overflow-hidden bg-background sm:-mx-8 lg:-mx-12 lg:h-(--workspace-frame-height) xl:-mx-16"
    >
      <div className={cn("flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4", notion.font)}>
        <BackButton href={`${base}${suffix}`} label="members" className="size-7 rounded-[6px]" />
        <BarTip label="Open in side peek">
          <Link href={`${base}?${peekParams.toString()}`} aria-label="Open in side peek" className={cn(barButtonClass, "hidden lg:inline-flex")}>
            <SidePeekIcon />
          </Link>
        </BarTip>
        <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
        {step(prevHref, "Previous member", <UpIcon />)}
        {step(nextHref, "Next member", <DownIcon />)}
        {index >= 0 ? (
          <span className={cn("hidden pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>
            {index + 1} of {ordered.length}
          </span>
        ) : null}
        <div className="flex-1" />
        {member ? (
          <MemberMenu
            member={member}
            isPending={actions.isPending}
            onRemove={
              editable
                ? () =>
                    actions.remove([member.userId]).then((ok) => {
                      if (ok) router.push(`${base}${suffix}`);
                      return ok;
                    })
                : undefined
            }
          />
        ) : null}
      </div>
      <div data-workspace-scroll className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", notion.font)}>
        <div className={cn(peekColumn, "pt-3 pb-20")}>
          {member && name ? (
            <React.Fragment key={member.userId}>
              <MemberProfile
                workspaceSlug={workspaceSlug}
                member={member}
                stats={stats}
                topPosts={topPosts}
                statsLoaded={loaded}
                onRoleChange={editable ? (role) => void actions.changeRole([member.userId], role) : undefined}
              />
              <MemberActivity workspaceSlug={workspaceSlug} userId={member.userId} initialActivity={initialActivity} />
            </React.Fragment>
          ) : isPending ? null : (
            <p className={cn("m-0 text-sm", notion.label)}>This person is no longer a member of the workspace.</p>
          )}
        </div>
      </div>
    </section>
  );
}
