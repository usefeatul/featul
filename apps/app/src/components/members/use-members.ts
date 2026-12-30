"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { readApiErrorMessage } from "@/hooks/postApiError";
import { getSlugFromPath } from "@/config/nav";
import { parseMemberView, type MemberSort, type MemberGroup } from "@/lib/member/view";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";
import { fetchMemberCounts, fetchTeamDirectory, type TeamDirectory } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import type { Invite, Member, Role } from "@/types/team";

const EMPTY: TeamDirectory = { members: [], invites: [], meId: null };

/** Members, open invites, and what the signed-in one may do with them. */
export function useDirectory(slug: string) {
  const { data = EMPTY, isPending } = useQuery({
    queryKey: teamQueryKeys.directory(slug),
    queryFn: () => fetchTeamDirectory(slug),
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
  const me = data.members.find((member) => member.userId === data.meId);
  // Inviting, roles and removal are the owner's and admins' to do; the server enforces the same.
  const canManage = Boolean(me && (me.isOwner || me.role === "admin"));

  return { ...data, isPending, canManage };
}

export function useMemberCounts(slug: string) {
  const { data = {} } = useQuery({
    queryKey: teamQueryKeys.memberCounts(slug),
    queryFn: () => fetchMemberCounts(slug),
    staleTime: 60_000,
  });
  return data;
}

/** The owner keeps their role, and nobody changes or removes their own here. */
export function canChange(member: Pick<Member, "userId" | "isOwner">, meId: string | null, canManage: boolean) {
  return canManage && !member.isOwner && member.userId !== meId;
}

/** The table's filter and sort, kept in the URL without reloading the page. */
export function useMemberViewState() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const view = useMemo(() => parseMemberView(Object.fromEntries(searchParams)), [searchParams]);

  const setView = useCallback(
    (changes: { role?: MemberGroup | null; sort?: MemberSort | null }) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const query = params.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
    [pathname, searchParams],
  );

  return { slug, view, setView };
}

type Response = { ok: boolean; json: () => Promise<unknown> };

async function send(request: Promise<unknown>, fallback: string) {
  const response = (await request) as Response;
  if (!response.ok) throw new Error(await readApiErrorMessage(response as never, fallback));
}

const messageOf = (error: unknown, fallback: string) => (error instanceof Error && error.message) || fallback;

/** Role changes, removals and invite actions, shown at once and checked against the server. */
export function useMemberActions(slug: string) {
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);

  const refresh = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: teamQueryKeys.directory(slug) }),
        queryClient.invalidateQueries({ queryKey: teamQueryKeys.members(slug) }),
      ]),
    [queryClient, slug],
  );

  const update = useCallback(
    (change: (current: TeamDirectory) => TeamDirectory) =>
      queryClient.setQueryData<TeamDirectory>(teamQueryKeys.directory(slug), (current) =>
        current ? change(current) : current,
      ),
    [queryClient, slug],
  );

  const run = useCallback(
    async (work: () => Promise<void>, done: string, failed: string) => {
      setIsPending(true);
      try {
        await work();
        toast.success(done);
        return true;
      } catch (error) {
        toast.error(messageOf(error, failed));
        return false;
      } finally {
        setIsPending(false);
        void refresh();
      }
    },
    [refresh],
  );

  const changeRole = (userIds: string[], role: Role) => {
    update((current) => ({
      ...current,
      members: current.members.map((member) => (userIds.includes(member.userId) ? { ...member, role } : member)),
    }));
    return run(
      async () => {
        for (const userId of userIds) {
          await send(client.team.updateRole.$post({ slug, userId, role }), "Couldn't change the role");
          captureAnalyticsEvent(analyticsEvents.memberRoleUpdated, { workspace_slug: slug, role });
        }
      },
      userIds.length > 1 ? "Roles updated" : "Role updated",
      "Couldn't change the role",
    );
  };

  const remove = (userIds: string[]) =>
    run(
      async () => {
        for (const userId of userIds) {
          await send(client.team.removeMember.$post({ slug, userId }), "Couldn't remove the member");
          captureAnalyticsEvent(analyticsEvents.memberRemoved, { workspace_slug: slug });
          update((current) => ({ ...current, members: current.members.filter((member) => member.userId !== userId) }));
        }
      },
      userIds.length > 1 ? "Members removed" : "Member removed",
      "Couldn't remove the member",
    );

  const resendInvite = (invite: Invite) =>
    run(
      async () => {
        await send(client.team.resendInvite.$post({ slug, inviteId: invite.id }), "Couldn't resend the invite");
        captureAnalyticsEvent(analyticsEvents.inviteResent, { workspace_slug: slug, role: invite.role });
      },
      "Invite resent",
      "Couldn't resend the invite",
    );

  const revokeInvite = (invite: Invite) =>
    run(
      async () => {
        await send(client.team.revokeInvite.$post({ slug, inviteId: invite.id }), "Couldn't revoke the invite");
        captureAnalyticsEvent(analyticsEvents.inviteRevoked, { workspace_slug: slug });
        update((current) => ({ ...current, invites: current.invites.filter((item) => item.id !== invite.id) }));
      },
      "Invite revoked",
      "Couldn't revoke the invite",
    );

  return { isPending, refresh, changeRole, remove, resendInvite, revokeInvite };
}
