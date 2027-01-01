"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import PlanNotice from "../global/PlanNotice";
import { LockedAddRow, LockedNewButton, countLocked } from "../global/locks";
import { SeatsCard } from "@/components/help/notion/authors";
import { memberName } from "@/lib/member/view";
import { Button } from "@featul/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@featul/ui/components/table";
import { client } from "@featul/api/client";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import InviteMemberModal from "./InviteMemberModal";
import { useCanInvite } from "@/hooks/useWorkspaceAccess";
import MemberRow from "./MemberRow";
import InvitesList from "./InvitesList";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";
import type { Member, Invite } from "../../../types/team";
import { getPlanLabel, getPlanLimits, normalizePlan } from "@/lib/plan";
import { PlainTable, plainGroupsClass, useSettingsPlain } from "../global/plain";
import { PlainEmptyTable } from "../global/empty";

interface TeamSectionProps {
  slug: string;
  initialMembers?: Member[];
  initialInvites?: Invite[];
  initialMeId?: string | null;
  initialPlan?: string;
}

interface TeamQueryData {
  members: Member[];
  invites: Invite[];
  meId: string | null;
}

export default function TeamSection({
  slug,
  initialMembers,
  initialInvites,
  initialMeId,
  initialPlan,
}: TeamSectionProps) {
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [menuFor, setMenuFor] = React.useState<string | null>(null);
  const queryClient = useQueryClient();
  const initialData: TeamQueryData | undefined =
    initialMembers || initialInvites || initialMeId
      ? {
          members: initialMembers || [],
          invites: initialInvites || [],
          meId: initialMeId ?? null,
        }
      : undefined;

  const {
    data = initialData || { members: [], invites: [], meId: null },
    isLoading,
    refetch,
  } = useQuery<TeamQueryData>({
    queryKey: ["team", slug],
    queryFn: async (): Promise<TeamQueryData> => {
      const res = await client.team.membersByWorkspaceSlug.$get({ slug });
      const d = (await res.json()) as {
        members?: Member[];
        invites?: Invite[];
        meId?: string | null;
      };

      return {
        members: d?.members || [],
        invites: d?.invites || [],
        meId: d?.meId ?? null,
      };
    },
    initialData,
    staleTime: 30000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
  });
  const { loading: inviteAccessLoading, canInvite } = useCanInvite(slug);
  const plain = useSettingsPlain();

  const refresh = async (): Promise<void> => {
    await refetch();
  };

  const handleRoleChange = async (
    userId: string,
    newRole: "admin" | "member" | "viewer",
  ): Promise<void> => {
    try {
      const res = await client.team.updateRole.$post({
        slug,
        userId,
        role: newRole,
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(err?.message || "Update failed");
      }
      toast.success("Role updated");
      captureAnalyticsEvent(analyticsEvents.memberRoleUpdated, {
        workspace_slug: slug,
        role: newRole,
      });
      queryClient.setQueryData<TeamQueryData>(["team", slug], (prev) => {
        const current: TeamQueryData = prev || {
          members: [],
          invites: [],
          meId: null,
        };

        const nextMembers = current.members.map((member) =>
          member.userId === userId ? { ...member, role: newRole } : member,
        );

        return { ...current, members: nextMembers };
      });
      setMenuFor(null);
    } catch (e: unknown) {
      toast.error(
        (e as { message?: string })?.message || "Failed to update role",
      );
    }
  };

  const handleRemoveMember = async (userId: string): Promise<void> => {
    try {
      const res = await client.team.removeMember.$post({ slug, userId });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(err?.message || "Remove failed");
      }
      toast.success("Member removed");
      captureAnalyticsEvent(analyticsEvents.memberRemoved, {
        workspace_slug: slug,
      });
      queryClient.setQueryData<TeamQueryData>(["team", slug], (prev) => {
        const current: TeamQueryData = prev || {
          members: [],
          invites: [],
          meId: null,
        };

        const nextMembers = current.members.filter(
          (member) => member.userId !== userId,
        );

        return { ...current, members: nextMembers };
      });
    } catch (e: unknown) {
      toast.error(
        (e as { message?: string })?.message || "Failed to remove member",
      );
    }
  };

  const inviteButton = (
    <Button
      type="button"
      onClick={() => setInviteOpen(true)}
      disabled={isLoading || inviteAccessLoading || !canInvite}
    >
      Invite member
    </Button>
  );
  const inviteModal = (
    <InviteMemberModal
      slug={slug}
      open={inviteOpen}
      onOpenChange={setInviteOpen}
      plan={initialPlan}
      currentMemberCount={(data.members || []).length}
      onInvited={async () => { await refresh(); }}
    />
  );

  if (plain) {
    // Window (Paper A · Rows): the seat limit sits beside the heading, people are quiet rows.
    const members = data.members || [];
    // Every seat taken: Invite turns grey with the seat lock, and the table ends in a locked
    // "Invite member" row, as on the Members page. Both open the plans.
    const seatsFull = canInvite && countLocked(initialPlan, "maxMembers", members.length);
    const seatsLock = {
      slug,
      plan: initialPlan,
      countKey: "maxMembers" as const,
      count: members.length,
      noun: "seats",
      note: "Remove someone to make room. Pending invites don't take a seat until accepted.",
      card:
        normalizePlan(initialPlan || "free") === "free" ? (
          <SeatsCard
            people={members.map((m) => ({ id: m.userId, name: memberName(m), image: m.image ?? null }))}
            note="Invites still pending don't take a seat until they're accepted."
          />
        ) : undefined,
    };
    const invites = data.invites || [];
    const maxMembers = initialPlan ? getPlanLimits(normalizePlan(initialPlan)).maxMembers : undefined;
    const memberMeta =
      typeof maxMembers === "number"
        ? `${members.length} of ${maxMembers} on ${getPlanLabel(initialPlan || "free")}`
        : members.length > 0
          ? `${members.length}`
          : undefined;
    return (
      <div className={plainGroupsClass}>
        <SectionCard
          title="Members"
          meta={memberMeta}
          action={seatsFull ? <LockedNewButton {...seatsLock}>Invite member</LockedNewButton> : inviteButton}
        >
          {members.length === 0 && !isLoading ? (
            <PlainEmptyTable
              kind="member"
              label="Members"
              head={
                <>
                  <span className="flex-[1.2]">Name</span>
                  <span className="flex-1 max-sm:hidden">Email</span>
                  <span className="w-24 shrink-0 pr-4 text-right">Role</span>
                </>
              }
              title="No members yet"
              line="Bring your team in to triage feedback together."
              action={{ label: "Invite people", onClick: () => setInviteOpen(true) }}
            />
          ) : (
          <PlainTable
            label="Members"
            head={
              <>
                <span className="flex-[1.2]">Name</span>
                <span className="flex-1 max-sm:hidden">Email</span>
                <span className="w-24 shrink-0 pr-4 text-right">Role</span>
              </>
            }
          >
            {members.map((m: Member) => (
              <MemberRow
                key={m.userId}
                m={m}
                menuFor={menuFor}
                setMenuFor={setMenuFor}
                onRoleChange={handleRoleChange}
                onRemoveMember={handleRemoveMember}
              />
            ))}
            {seatsFull ? <LockedAddRow {...seatsLock}>Invite member</LockedAddRow> : null}
          </PlainTable>
          )}
        </SectionCard>
        <SectionCard title="Pending invites" meta={invites.length > 0 ? `${invites.length}` : undefined}>
          <InvitesList slug={slug} invites={invites} loading={isLoading} onChanged={refresh} />
        </SectionCard>
        {inviteModal}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionCard
        title="Members"
        contentClassName="py-1"
        action={
          <Button
            type="button"
            onClick={() => setInviteOpen(true)}
            disabled={isLoading || inviteAccessLoading || !canInvite}
          >
            Invite member
          </Button>
        }
      >
        <Table variant="settings" containerClassName="-mx-5 w-[calc(100%+2.5rem)]">
          <TableHeader className="sr-only">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role and actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data.members || []).length === 0 && !isLoading ? (
              <TableRow>
                <TableCell colSpan={2} className="py-6 text-muted-foreground">No members</TableCell>
              </TableRow>
            ) : (
              (data.members || []).map((m: Member) => (
                <MemberRow
                  key={m.userId}
                  m={m}
                  menuFor={menuFor}
                  setMenuFor={setMenuFor}
                  onRoleChange={handleRoleChange}
                  onRemoveMember={handleRemoveMember}
                />
              ))
            )}
          </TableBody>
        </Table>
      </SectionCard>
      <SectionCard title="Pending invites" contentClassName="py-1">
        <InvitesList slug={slug} invites={data.invites || []} loading={isLoading} onChanged={refresh} />
      </SectionCard>
      <InviteMemberModal
        slug={slug}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        plan={initialPlan}
        currentMemberCount={(data.members || []).length}
        onInvited={async () => { await refresh(); }}
      />
      <PlanNotice slug={slug} feature="team" plan={initialPlan} membersCount={(data.members || []).length} />
    </div>
  );
}
