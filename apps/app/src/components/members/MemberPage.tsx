"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { BackButton } from "@/components/global/BackButton";
import { CollectIcon, ChangelogIcon, RequestsIcon, TagIcon } from "@/components/global/icons";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { DownIcon, SidePeekIcon, UpIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { CATEGORY_FILTERS, type ActivityCategory } from "@/components/team/activity/utils";
import { useMemberActivityQuery } from "@/components/team/useMemberActivityQuery";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { useBreadcrumbPage } from "@/lib/breadcrumb/store";
import { memberName, orderMembers, parseMemberView } from "@/lib/member/view";
import type { MemberStats, MemberTopPost } from "@/lib/team";
import type { PaginatedActivity } from "@/types/activity";
import { ActivityEmpty } from "./ActivityEmpty";
import ActivityFeed from "./ActivityFeed";
import { ActivityHeatmap, useActivityDays } from "./ActivityHeatmap";
import { MemberMenu } from "./MemberMenu";
import MemberProfile, { useMemberStats } from "./MemberProfile";
import { canChange, useDirectory, useMemberActions, useMemberCounts } from "./use-members";

const AllIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden className="size-3.5">
    <path fill="currentColor" d="M2 3h2.4v2.4H2zm4 .2h8v2H6zM2 6.8h2.4v2.4H2zm4 .2h8v2H6zm-4 3.6h2.4V13H2zm4 .2h8v2H6z" />
  </svg>
);

const CATEGORY_ICON: Record<ActivityCategory, React.ReactNode> = {
  all: <AllIcon />,
  posts: <RequestsIcon aria-hidden className="size-3.5" size={14} />,
  comments: <CollectIcon aria-hidden className="size-3.5" size={14} />,
  changelog: <ChangelogIcon aria-hidden className="size-3.5" />,
  tags: <TagIcon aria-hidden className="size-3.5" size={14} />,
};

function ActivitySection({
  workspaceSlug,
  userId,
  initialActivity,
}: {
  workspaceSlug: string;
  userId: string;
  initialActivity: PaginatedActivity;
}) {
  const {
    items,
    categoryFilter,
    setCategoryFilter,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useMemberActivityQuery({ slug: workspaceSlug, userId, initialActivity });
  const dayTotals = useActivityDays(workspaceSlug, userId);

  // The next page loads as its end comes into view.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = end.current;
    if (!node || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <section className="pt-8">
      <ActivityHeatmap workspaceSlug={workspaceSlug} userId={userId} />
      {/* The same soft band as the table's column names. */}
      <div className="flex min-h-9 items-center gap-1 rounded-[8px] bg-[#37352F]/[0.035] p-1 dark:bg-white/[0.035]">
        <div role="tablist" aria-label="Kind of activity" className="scrollbar-hide flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1">
          {CATEGORY_FILTERS.map((filter) => {
            const active = filter.id === categoryFilter;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(filter.id)}
                className={cn(
                  "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-1.5 text-sm sm:px-2.5",
                  active
                    ? cn("bg-[#37352F]/[0.07] dark:bg-white/[0.08]", notion.text)
                    : cn(notion.label, notion.hover, "hover:text-[#37352F] dark:hover:text-[#D4D4D4]"),
                )}
              >
                {/* Words alone on a phone, so the kinds fit one line. */}
                <span className="hidden sm:contents">{CATEGORY_ICON[filter.id]}</span>
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>
      <ActivityFeed
        items={items}
        workspaceSlug={workspaceSlug}
        dayTotals={categoryFilter === "all" ? dayTotals : null}
        hasMore={hasNextPage}
      />
      {!isPending && items.length === 0 ? <ActivityEmpty category={categoryFilter} className="py-12" /> : null}
      <div ref={end} className="h-px" />
      {isFetchingNextPage ? <p className={cn("m-0 py-3 text-sm", notion.faint)}>Loading more…</p> : null}
    </section>
  );
}

type MemberPageProps = {
  workspaceSlug: string;
  userId: string;
  initialStats: { stats: MemberStats; topPosts: MemberTopPost[] };
  initialActivity: PaginatedActivity;
};

/** A member as a page of their own: who they are, then everything they have done. */
export default function MemberPage({ workspaceSlug, userId, initialStats, initialActivity }: MemberPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { members, meId, canManage, isPending } = useDirectory(workspaceSlug);
  const counts = useMemberCounts(workspaceSlug);
  const actions = useMemberActions(workspaceSlug);
  const { stats, topPosts, loaded } = useMemberStats(workspaceSlug, userId, initialStats);
  const member = members.find((item) => item.userId === userId);
  const name = member ? memberName(member) : undefined;
  useBreadcrumbPage(name);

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
      <button type="button" aria-label={label} disabled className={barButtonClass}>{icon}</button>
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
      <div data-workspace-scroll className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6", notion.font)}>
        <div className="mx-auto w-full max-w-[760px] pt-6 pb-16 sm:pt-10">
          {member && name ? (
            <React.Fragment key={member.userId}>
              <MemberProfile
                workspaceSlug={workspaceSlug}
                member={member}
                stats={stats}
                topPosts={topPosts}
                statsLoaded={loaded}
                large
                onRoleChange={editable ? (role) => void actions.changeRole([member.userId], role) : undefined}
              />
              <ActivitySection workspaceSlug={workspaceSlug} userId={member.userId} initialActivity={initialActivity} />
            </React.Fragment>
          ) : isPending ? null : (
            <p className={cn("m-0 text-sm", notion.label)}>This person is no longer a member of the workspace.</p>
          )}
        </div>
      </div>
    </section>
  );
}
