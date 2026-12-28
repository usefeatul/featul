"use client"

import { useQuery } from "@tanstack/react-query"
import { useSession } from "@featul/auth/client"
import { fetchWorkspaceMembers, teamQueryKeys } from "@/lib/team/client"

/** The workspace's members, and whether the signed-in one may act for the others. */
export function useTeamMembers(workspaceSlug: string, enabled = true) {
  const { data: session } = useSession()
  const meId = session?.user?.id ?? ""
  const { data: members = [] } = useQuery({
    queryKey: teamQueryKeys.members(workspaceSlug),
    queryFn: () => fetchWorkspaceMembers(workspaceSlug),
    enabled,
  })
  const me = members.find((member) => member.userId === meId)
  // Viewers can't post or vote for someone else; the server enforces the same rule.
  const canActForOthers = Boolean(me && (me.isOwner || me.role !== "viewer"))

  return { members, meId, canActForOthers }
}
