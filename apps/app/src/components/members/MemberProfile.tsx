"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { AnalyticsIcon, CalendarDays, MailIcon, ShieldIcon } from "@/components/global/icons";
import { Heading, InlineTable, StatusTag, peekTitleClass } from "@/components/global/peek/blocks";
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
  onRoleChange,
}: {
  workspaceSlug: string;
  member: Member;
  stats: MemberStats;
  topPosts: MemberTopPost[];
  statsLoaded: boolean;
  /** Left out when the role can't be changed here. */
  onRoleChange?: (role: Role) => void;
}) {
  const name = memberName(member);

  return (
    <>
      {/* The name under a large avatar, as a Notion page stacks its icon. */}
      <div className="flex flex-col items-start gap-3.5">
        <Avatar className="size-[72px] shrink-0 bg-muted">
          <AvatarImage src={member.image || randomAvatarUrl(member.userId)} alt="" />
          <AvatarFallback className="text-2xl">{getInitials(name)}</AvatarFallback>
        </Avatar>
        <h1 className={cn(peekTitleClass, notion.text)}>{name}</h1>
      </div>

      <dl className={cn("m-0 mt-2.5 border-b pb-4 text-sm [&>div]:min-h-8", notion.divider, notion.text)}>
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
        <section className="flex flex-col gap-1.5 pt-4">
          <Heading count={stats.posts}>Top requests</Heading>
          <InlineTable
            columns={[{ label: "Request" }, { label: "Status", width: 130 }, { label: "Votes", width: 72 }]}
            rows={topPosts.map((post) => ({
              key: post.id,
              cells: [
                <Link key="title" href={`/workspaces/${workspaceSlug}/requests/${post.slug}`} className="truncate hover:underline">
                  {post.title}
                </Link>,
                <StatusTag key="status" status={post.status} />,
                <span key="votes" className="tabular-nums">{post.upvotes}</span>,
              ],
            }))}
          />
        </section>
      ) : null}

    </>
  );
}
