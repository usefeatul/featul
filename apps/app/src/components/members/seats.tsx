"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { Plus } from "@/components/global/icons";
import { SeatsCard } from "@/components/help/notion/authors";
import { CountLockTag, LockedProperty } from "@/components/help/notion/trends";
import type { HelpPerson } from "@/components/help/types";
import { notion } from "@/components/requests/page/notion";
import { gridLine, tableInset } from "@/components/requests/table";
import { memberName } from "@/lib/member/view";
import { getPlanLimits } from "@/lib/plan";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";
import { useDirectory } from "./use-members";

/**
 * The members in seats, and whether the free plan has none left. The server counts active members
 * only, as the directory lists them; invites take a seat once accepted.
 */
export function useSeats(slug: string) {
  const { data: workspace } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(slug),
    queryFn: () => fetchWorkspaceBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
    refetchOnMount: false,
  });
  const { members, isPending } = useDirectory(slug);
  const limit = getPlanLimits("free").maxMembers;
  const people: HelpPerson[] = members.map((member) => ({
    id: member.userId,
    name: memberName(member),
    image: member.image ?? null,
  }));
  const full = workspace?.plan === "free" && !isPending && limit !== null && people.length >= limit;
  return { full, people, limit };
}

/** "Invite by email" once every free seat is taken: the same row, faded, with a lock that opens the plans. */
export function LockedInviteByEmailRow({ workspaceSlug }: { workspaceSlug: string }) {
  const { people, limit } = useSeats(workspaceSlug);
  const more = getPlanLimits("starter").maxMembers;
  if (limit === null) return null;
  return (
    <li className={cn("flex h-[34px] list-none", tableInset, notion.font)}>
      <div className={cn("flex min-w-0 flex-1 items-center border-b px-0.5", gridLine)}>
        <LockedProperty
          workspaceSlug={workspaceSlug}
          label={`${people.length} of ${limit} seats used. Starter has room for ${more ?? "more"}.`}
          bare
          wrapperClassName="flex"
          triggerClassName={cn(
            "flex h-7 cursor-pointer items-center gap-2 rounded-[5px] pr-1 pl-1.5 text-sm",
            notion.hover,
            notion.faint,
          )}
          card={<SeatsCard people={people} note="Invites still pending don't take a seat until they're accepted." />}
        >
          <Plus aria-hidden className="size-3.5" />
          Invite by email
          <CountLockTag count={people.length} limit={limit} />
        </LockedProperty>
      </div>
    </li>
  );
}
