"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { TickIcon } from "@/components/global/icons";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { buildRequestsUrl, toggleValue } from "@/utils/request";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { getInitials } from "@/utils/user";
import type { Member } from "@/types/team";

/** Faces shown before the rest fold into "+N". */
const SHOWN = 4;
const FALLBACK_COLORS = ["bg-teal-600", "bg-rose-700/80", "bg-lime-700", "bg-violet-600"];
/** Every face and the "+N" share one box, so none of them sits larger than the rest. The outer
    line in the page colour is what keeps stacked tiles readable. */
const TILE =
  "relative flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-muted shadow-[0_0_0_1.5px_var(--background)] hover:z-10 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
/** Fades what is inside a tile, not the tile, or the one stacked beneath would show through. */
const TILE_DIMMED =
  "[&_[data-slot^=avatar-]]:opacity-45 [&_[data-slot^=avatar-]]:transition-opacity hover:[&_[data-slot^=avatar-]]:opacity-100";
/** How far a tile tucks over the one before it, and the room a picked one gets on each side. */
const STACKED = -5;
const APART = 5;

function memberName(member: Member) {
  return member.name || member.email || "Member";
}

function Face({ member, index, className }: { member: Member; index: number; className?: string }) {
  return (
    <Avatar className={cn("size-full rounded-[9px] bg-muted bg-none shadow-none after:hidden dark:shadow-none", className)}>
      {member.image ? <AvatarImage src={member.image} alt="" className="rounded-[inherit]" /> : null}
      <AvatarFallback
        className={cn("rounded-[inherit] text-[10px] font-semibold text-white", FALLBACK_COLORS[index % FALLBACK_COLORS.length])}
      >
        {getInitials(memberName(member))}
      </AvatarFallback>
    </Avatar>
  );
}

/** The border that settles onto a picked tile. Drawn inside it, so the tile keeps its size. */
function SelectedBorder({ active, transition }: { active: boolean; transition: Transition }) {
  return (
    <AnimatePresence initial={false}>
      {active ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[9px] shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_3.5px_var(--background)]"
          initial={{ opacity: 0, scale: 1.35 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.35 }}
          transition={transition}
        />
      ) : null}
    </AnimatePresence>
  );
}

/** Narrows the list to posts written by the picked teammates. */
export default function TeamFilter({ workspaceSlug, className }: { workspaceSlug: string; className?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { members } = useTeamMembers(workspaceSlug);
  const saved = parseRequestFiltersFromSearchParams(searchParams).author;
  // A face moves as soon as it is picked, without waiting for the list to come back.
  const [selected, setSelected] = React.useOptimistic(saved);
  const reduceMotion = useReducedMotion();

  if (members.length === 0) return null;

  const toggle = (userId: string) => {
    const author = toggleValue(selected, userId);
    const href = buildRequestsUrl(workspaceSlug, searchParams, { author, page: 1 });
    React.startTransition(() => {
      setSelected(author);
      router.push(href, { scroll: false });
    });
  };

  const shown = members.slice(0, SHOWN);
  const rest = members.slice(SHOWN);
  const restSelected = rest.some((member) => selected.includes(member.userId));

  const picked = [...shown.map((member) => selected.includes(member.userId)), restSelected];
  const spring: Transition = reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 32 };
  /** Where the tile at `index` sits, and the hop it makes on its way out of the stack. */
  const place = (index: number) => ({
    initial: false as const,
    animate: {
      marginLeft: index === 0 ? 0 : picked[index] || picked[index - 1] ? APART : STACKED,
      y: picked[index] && !reduceMotion ? [0, -5, 0] : 0,
    },
    transition: { marginLeft: spring, y: { duration: reduceMotion ? 0 : 0.32, ease: "easeOut" as const } },
  });

  return (
    <div role="group" aria-label="Filter by teammate" className={cn("items-center", className)}>
      <span aria-hidden className="mr-3 h-[18px] w-px bg-border" />
      {shown.map((member, index) => {
        const active = selected.includes(member.userId);
        return (
          <ActionTooltip key={member.userId} label={memberName(member)}>
            <motion.button
              {...place(index)}
              type="button"
              onClick={() => toggle(member.userId)}
              aria-pressed={active}
              aria-label={`Posts by ${memberName(member)}`}
              className={cn(TILE, active && "z-10", selected.length > 0 && !active && TILE_DIMMED)}
            >
              <Face key="face" member={member} index={index} />
              <SelectedBorder key="border" active={active} transition={spring} />
            </motion.button>
          </ActionTooltip>
        );
      })}
      {rest.length > 0 ? (
        <Popover>
          <ActionTooltip label="More teammates">
            <PopoverTrigger asChild>
              <motion.button
                {...place(shown.length)}
                type="button"
                aria-label="More teammates"
                className={cn(
                  TILE,
                  "text-[11px] font-semibold text-muted-foreground hover:text-foreground",
                  restSelected && "z-10",
                )}
              >
                <span key="count">+{rest.length}</span>
                <SelectedBorder key="border" active={restSelected} transition={spring} />
              </motion.button>
            </PopoverTrigger>
          </ActionTooltip>
          <PopoverContent align="start" list className="w-fit min-w-0">
            <PopoverList className="max-h-64 overflow-y-auto">
              {rest.map((member, index) => (
                <PopoverListItem
                  key={member.userId}
                  role="menuitemcheckbox"
                  aria-checked={selected.includes(member.userId)}
                  onClick={() => toggle(member.userId)}
                >
                  <Face member={member} index={SHOWN + index} className="size-5 rounded-md" />
                  <span className="max-w-48 truncate text-sm">{memberName(member)}</span>
                  {selected.includes(member.userId) ? <TickIcon className="ml-auto size-3.5" /> : null}
                </PopoverListItem>
              ))}
            </PopoverList>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
