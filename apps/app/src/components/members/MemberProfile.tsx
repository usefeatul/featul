"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { AnalyticsIcon, CalendarDays, MailIcon, ShieldIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { VotesPropIcon } from "@/components/requests/page/icons";
import { longDate, notion } from "@/components/requests/page/notion";
import { memberName } from "@/lib/member/view";
import { EMPTY_MEMBER_STATS, type MemberStats, type MemberTopPost } from "@/lib/team";
import { fetchMemberStats } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import type { Member, Role } from "@/types/team";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import { RoleChip, RoleMenu } from "./RoleMenu";

export function useMemberStats(slug: string, userId: string, initialData?: { stats: MemberStats; topPosts: MemberTopPost[] }) {
  const { data } = useQuery({
    queryKey: teamQueryKeys.memberStats(slug, userId),
    queryFn: () => fetchMemberStats(slug, userId),
    initialData,
    staleTime: 30_000,
  });
  return { stats: data?.stats ?? EMPTY_MEMBER_STATS, topPosts: data?.topPosts ?? [], loaded: Boolean(data) };
}

const many = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function Property({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[34px] items-center">
      <dt className={cn("flex w-[132px] shrink-0 items-center gap-2 sm:w-[160px]", notion.label)}>
        <span aria-hidden className={cn("flex", notion.icon)}>{icon}</span>
        {label}
      </dt>
      <dd className="m-0 flex min-w-0 flex-1 items-center">{children}</dd>
    </div>
  );
}

export const sectionTitle = cn("m-0 text-sm font-semibold", notion.text);

/** Who a member is: avatar, name, properties and their most wanted requests. */
export default function MemberProfile({
  workspaceSlug,
  member,
  stats,
  topPosts,
  statsLoaded,
  large = false,
  onRoleChange,
}: {
  workspaceSlug: string;
  member: Member;
  stats: MemberStats;
  topPosts: MemberTopPost[];
  statsLoaded: boolean;
  /** The full page's larger heading. */
  large?: boolean;
  /** Left out when the role can't be changed here. */
  onRoleChange?: (role: Role) => void;
}) {
  const name = memberName(member);
  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar className={cn("shrink-0 bg-muted", large ? "size-16" : "size-[52px]")}>
          <AvatarImage src={member.image || randomAvatarUrl(member.userId)} alt="" />
          <AvatarFallback className="text-lg">{getInitials(name)}</AvatarFallback>
        </Avatar>
        <h1
          className={cn(
            "m-0 min-w-0 font-bold tracking-[-0.015em] wrap-break-word",
            large ? "text-[32px] leading-10 sm:text-[38px] sm:leading-[46px]" : "text-[28px] leading-9",
            notion.text,
          )}
        >
          {name}
        </h1>
      </div>

      <dl className={cn("m-0 mt-5 border-b pb-4 text-sm", notion.divider, notion.text)}>
        <Property label="Role" icon={<ShieldIcon className="size-3.5" size={14} />}>
          {onRoleChange ? <RoleMenu role={member.role} onChange={onRoleChange} /> : <RoleChip role={member.role} isOwner={member.isOwner} />}
        </Property>
        <Property label="Email" icon={<MailIcon className="size-3.5" size={14} />}>
          <a href={`mailto:${member.email}`} className="truncate hover:underline">{member.email}</a>
        </Property>
        {member.joinedAt ? (
          <Property label="Joined" icon={<CalendarDays className="size-3.5" size={14} />}>
            {longDate.format(new Date(member.joinedAt))}
          </Property>
        ) : null}
        <Property label="Totals" icon={<AnalyticsIcon className="size-3.5" size={14} />}>
          <span className="tabular-nums">
            {statsLoaded
              ? `${many(stats.posts, "request")} · ${many(stats.comments, "comment")} · ${many(stats.upvotes, "upvote")}`
              : ""}
          </span>
        </Property>
      </dl>

      {topPosts.length > 0 ? (
        <section className="pt-6">
          <div className="flex h-7 items-center gap-2">
            <h2 className={sectionTitle}>Top requests</h2>
            <span className={cn("text-[13px] tabular-nums", notion.faint)}>{stats.posts}</span>
          </div>
          <ul className="m-0 list-none p-0">
            {topPosts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/workspaces/${workspaceSlug}/requests/${post.slug}`}
                  className={cn("-mx-2.5 flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-sm", notion.text, notion.hover)}
                >
                  <StatusIcon status={post.status ?? "pending"} className="size-3.5 shrink-0" />
                  <span className="min-w-0 truncate">{post.title}</span>
                  <span className={cn("ml-auto flex shrink-0 items-center gap-1 text-[13px] tabular-nums", notion.label)}>
                    <VotesPropIcon aria-hidden className="size-3" size={12} />
                    {post.upvotes}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
