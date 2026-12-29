"use client";

import { useState } from "react";
import type { VoterSummary } from "@featul/api/post/voters";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { MemberList } from "@/components/global/MemberList";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { useVoters } from "../voters";
import { notion } from "./notion";
import { EmptyVotesIcon, PlusPropIcon } from "./icons";
import { EmptyNote } from "./empty";

/** Who upvoted, newest first, with your own vote and the team's "add a voter". */
export default function PageVoters({
  postId,
  workspaceSlug,
  upvotes,
  hasVoted,
  initialVoters,
  readonly,
  onUpvotesChange,
}: {
  postId: string;
  workspaceSlug: string;
  upvotes: number;
  hasVoted?: boolean;
  initialVoters?: VoterSummary;
  readonly?: boolean;
  onUpvotesChange: (upvotes: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const { tally, onVote, voters, votedIds, members, meId, canActForOthers, toggleMember, saving } = useVoters({
    postId,
    workspaceSlug,
    upvotes,
    hasVoted,
    initialVoters,
    readonly,
    onUpvotesChange,
  });
  const total = Math.max(tally.upvotes, voters.length);
  const more = total - voters.length;

  return (
    <section aria-labelledby="request-voters-heading" className="pt-9">
      <div className="flex items-center gap-2.5 pb-2">
        <h2
          id="request-voters-heading"
          className={cn("text-xl font-semibold leading-7 tracking-[-0.01em]", notion.text)}
        >
          Voters
        </h2>
        <span className={cn("flex-1 text-[15px] leading-5", notion.faint)}>
          {total} {total === 1 ? "person" : "people"}
        </span>
        {canActForOthers && !readonly ? (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex h-7 cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  notion.label,
                  notion.hover,
                )}
              >
                <PlusPropIcon className="size-4" />
                Add a voter
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" list>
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
        <UpvoteButton
          key={tally.revision}
          postId={postId}
          upvotes={tally.upvotes}
          hasVoted={tally.hasVoted}
          className="h-7 px-2.5"
          onChange={onVote}
        />
      </div>
      {voters.length > 0 ? (
        <ul className="flex flex-col">
          {voters.map((voter) => (
            <li key={voter.id} className="flex h-10 items-center gap-2.5">
              <PersonAvatar
                name={voter.name}
                image={voter.image}
                seed={voter.seed}
                className="size-6 rounded-[50%] after:hidden"
              />
              <span className={cn("min-w-0 truncate text-[15px] leading-5", notion.text)}>
                {voter.name}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={EmptyVotesIcon} className="h-9">
          No votes yet
        </EmptyNote>
      )}
      {more > 0 ? (
        <p className={cn("flex h-9 items-center text-sm", notion.faint)}>
          and {more} more {more === 1 ? "voter" : "voters"}
        </p>
      ) : null}
    </section>
  );
}
