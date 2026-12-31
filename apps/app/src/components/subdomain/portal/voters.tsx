"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { RecentVoter } from "@featul/api/post/voters";
import { cn } from "@featul/ui/lib/utils";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { notion } from "@/components/requests/page/notion";

/** Overlapping avatars of the latest upvoters, newest first. */
export function VoterStack({
  voters,
  max = 3,
  size = "sm",
  className,
}: {
  voters: RecentVoter[];
  max?: number;
  size?: "sm" | "lg";
  className?: string;
}) {
  if (voters.length === 0) return null;
  return (
    <ul
      aria-label="Recent upvoters"
      className={cn("m-0 flex list-none items-center p-0", size === "sm" ? "-space-x-2" : "-space-x-2.5", className)}
    >
      {voters.slice(0, max).map((voter) => (
        <li key={voter.id} title={voter.name} className="flex">
          <PersonAvatar
            name={voter.name}
            image={voter.image}
            seed={voter.seed}
            className={cn(
              "rounded-[50%] ring-2 ring-background after:hidden dark:shadow-none",
              size === "sm" ? "size-6" : "size-8",
            )}
          />
        </li>
      ))}
    </ul>
  );
}

/** "Aisha, Ravi and 87 others" */
export function describeVoters(voters: RecentVoter[], total: number) {
  const names = [...new Set(voters.map((voter) => voter.name.split(" ")[0] || voter.name))].slice(0, 2);
  if (names.length === 0) return "";
  const others = Math.max(total, voters.length) - names.length;
  if (others <= 0) return names.join(" and ");
  return `${names.join(", ")} and ${others} other${others === 1 ? "" : "s"}`;
}

export const publicVotersKey = (postId: string) => ["public-voters", postId] as const;

/** The upvote button, the latest upvoters and who they are, as on the workspace page. */
export function PublicVoteRow({
  postId,
  upvotes,
  hasVoted,
  initialVoters,
  onChange,
}: {
  postId: string;
  upvotes: number;
  hasVoted?: boolean;
  initialVoters?: RecentVoter[];
  onChange?: (upvotes: number, hasVoted: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [total, setTotal] = React.useState(upvotes);
  const { data } = useQuery({
    // Voting refreshes this, so your own avatar comes and goes.
    queryKey: publicVotersKey(postId),
    queryFn: async () => {
      const res = await client.post.publicVoters.$get({ postId });
      if (!res.ok) throw new Error("Could not load voters");
      const body = await res.json();
      return body.voters as RecentVoter[];
    },
    initialData: initialVoters,
    staleTime: 30_000,
    retry: false,
  });
  const voters = data ?? [];
  const summary = describeVoters(voters, total);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-1">
      <UpvoteButton
        postId={postId}
        upvotes={upvotes}
        hasVoted={hasVoted}
        className="h-8 px-3"
        onChange={(next) => {
          setTotal(next.upvotes);
          onChange?.(next.upvotes, next.hasVoted);
          void queryClient.invalidateQueries({ queryKey: publicVotersKey(postId) });
        }}
      />
      <VoterStack voters={voters} max={5} size="lg" />
      {summary ? <p className={cn("m-0 min-w-0 truncate text-[13px]", notion.faint)}>{summary}</p> : null}
    </div>
  );
}
