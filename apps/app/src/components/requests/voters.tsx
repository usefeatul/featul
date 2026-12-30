"use client"

import React, { useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { client } from "@featul/api/client"
import type { RecentVoter, VoterSummary } from "@featul/api/post/voters"
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover"
import { MemberList } from "@/components/global/MemberList"
import { PersonAvatar } from "@/components/global/PersonAvatar"
import { Plus } from "@/components/global/icons"
import { UpvoteButton } from "@/components/upvote/UpvoteButton"
import { useTeamMembers } from "@/hooks/useTeamMembers"
import type { Member } from "@/types/team"
import { ActionTooltip } from "@/components/global/ActionTooltip"

/** "Guest, Daly and 2 others" */
function describeVoters(voters: RecentVoter[], total: number) {
  const names = voters.slice(0, 2).map((voter) => voter.name.split(" ")[0])
  if (names.length === 0) return ""
  const others = Math.max(total, voters.length) - names.length
  if (others <= 0) return names.join(" and ")
  return `${names.join(", ")} and ${others} other${others === 1 ? "" : "s"}`
}

type VotersOptions = {
  postId: string
  workspaceSlug: string
  upvotes: number
  hasVoted?: boolean
  initialVoters?: VoterSummary
  readonly?: boolean
  /** Told about every new count, from either button. */
  onUpvotesChange?: (upvotes: number) => void
}

/** The vote count, who has upvoted, and the team's way to add a member's vote. */
export function useVoters({ postId, workspaceSlug, upvotes, hasVoted, initialVoters, readonly, onUpvotesChange }: VotersOptions) {
  const queryClient = useQueryClient()
  // `revision` remounts the button when the count changes from somewhere else.
  const [tally, setTally] = useState({ upvotes, hasVoted: Boolean(hasVoted), revision: 0 })
  const [saving, setSaving] = useState(false)
  const { members, meId, canActForOthers } = useTeamMembers(workspaceSlug, !readonly)
  const notify = useRef(onUpvotesChange)
  notify.current = onUpvotesChange
  useEffect(() => {
    notify.current?.(tally.upvotes)
  }, [tally.upvotes])

  const { data } = useQuery({
    // Voting invalidates this key, so your own avatar appears and disappears.
    queryKey: ["post-voters", postId],
    queryFn: async () => {
      const res = await client.post.recentVoters.$get({ postId })
      if (!res.ok) throw new Error("Could not load voters")
      return await res.json()
    },
    initialData: initialVoters,
    staleTime: 10_000,
  })
  const voters = data?.voters ?? []
  const votedIds = new Set(data?.userIds)

  const toggleMember = async (member: Member) => {
    if (saving) return
    setSaving(true)
    const voted = !votedIds.has(member.userId)
    try {
      const res = await client.post.setMemberVote.$post({ postId, userId: member.userId, voted })
      if (!res.ok) throw new Error("Could not update the vote")
      const result = await res.json()
      await Promise.all(
        [["post-voters", postId], ["post-vote-status", postId], ["member-stats"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
      setTally((current) => ({
        upvotes: result.upvotes,
        hasVoted: member.userId === meId ? voted : current.hasVoted,
        revision: current.revision + 1,
      }))
    } catch {
      toast.error("Could not update the vote. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const onVote = (next: { upvotes: number; hasVoted: boolean }) => setTally((current) => ({ ...current, ...next }))

  return { tally, onVote, voters, votedIds, members, meId, canActForOthers, toggleMember, saving }
}

/** The upvote button, who has upvoted, and a way for the team to add a member's vote. */
export function VoteRow({
  postId,
  workspaceSlug,
  upvotes,
  hasVoted,
  initialVoters,
  readonly,
  children,
}: {
  postId: string
  workspaceSlug: string
  upvotes: number
  hasVoted?: boolean
  initialVoters?: VoterSummary
  readonly?: boolean
  /** Sits at the far end of the row. */
  children?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const { tally, onVote, voters, votedIds, members, meId, canActForOthers, toggleMember, saving } = useVoters({
    postId,
    workspaceSlug,
    upvotes,
    hasVoted,
    initialVoters,
    readonly,
  })
  const summary = describeVoters(voters, tally.upvotes)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <UpvoteButton
        key={tally.revision}
        postId={postId}
        upvotes={tally.upvotes}
        hasVoted={tally.hasVoted}
        className="h-8 px-3"
        onChange={onVote}
      />

      {voters.length > 0 || canActForOthers ? (
        <div className="flex items-center gap-2">
          {voters.length > 0 ? (
            <ul aria-label="Recent upvoters" className="flex items-center -space-x-2.5">
              {voters.map((voter) => (
                <li key={voter.id} title={voter.name} className="flex">
                  <PersonAvatar
                    name={voter.name}
                    image={voter.image}
                    seed={voter.seed}
                    className="size-8 rounded-[50%] ring-2 ring-background after:hidden dark:shadow-none"
                  />
                </li>
              ))}
            </ul>
          ) : null}

          {canActForOthers && !readonly ? (
            <Popover open={open} onOpenChange={setOpen}>
              <ActionTooltip label="Add a voter">
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Add a voter"
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[50%] border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </PopoverTrigger>
              </ActionTooltip>
              <PopoverContent align="start" list>
                <MemberList
                  members={members}
                  meId={meId}
                  role="menuitemcheckbox"
                  isSelected={(userId) => votedIds.has(userId)}
                  onSelect={toggleMember}
                  disabled={saving}
                />
              </PopoverContent>
            </Popover>
          ) : null}
        </div>
      ) : null}

      {summary ? <p className="min-w-0 truncate text-[13px] text-muted-foreground">{summary}</p> : null}

      {children ? <div className="ml-auto flex items-center gap-2">{children}</div> : null}
    </div>
  )
}
