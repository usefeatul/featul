"use client";

import { useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { AccountIcon, CaretDownIcon, EyeIcon, ShieldIcon } from "@/components/global/icons";
import { notionChip, type NotionColor } from "@/components/requests/page/notion";
import { ROLES, ROLE_LABELS } from "@/lib/member/view";
import type { Role } from "@/types/team";

export const ROLE_COLOR: Record<Role | "owner", NotionColor> = {
  owner: "purple",
  admin: "blue",
  member: "gray",
  viewer: "brown",
};

const ROLE_ICON = { admin: ShieldIcon, member: AccountIcon, viewer: EyeIcon } as const;
const ROLE_ICON_COLOR = { admin: "text-[#5B97BD]", member: "text-[#91918E]", viewer: "text-[#A27763]" } as const;

/** The three roles as menu lines, ticking the current one. */
export function RoleItems({ value, onPick }: { value?: Role; onPick: (role: Role) => void }) {
  return (
    <PopoverList>
      {ROLES.map((role) => {
        const Icon = ROLE_ICON[role];
        return (
          <PopoverListItem
            key={role}
            role={value ? "menuitemradio" : "menuitem"}
            aria-checked={value ? value === role : undefined}
            onClick={() => onPick(role)}
          >
            <Icon aria-hidden className={cn("size-3.5", ROLE_ICON_COLOR[role])} size={14} />
            <span className="text-sm">{ROLE_LABELS[role]}</span>
            {value === role ? <span className="ml-auto text-xs">✓</span> : null}
          </PopoverListItem>
        );
      })}
    </PopoverList>
  );
}

const chipClass = "inline-flex h-5 min-w-0 items-center gap-1.5 rounded-full px-2 text-xs whitespace-nowrap";

export function RoleChip({ role, isOwner }: { role: Role; isOwner?: boolean }) {
  const color = notionChip[ROLE_COLOR[isOwner ? "owner" : role]];
  return (
    <span className={cn(chipClass, color.chip)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", color.dot)} />
      <span className="truncate">{isOwner ? "Owner" : ROLE_LABELS[role]}</span>
    </span>
  );
}

/** The role as a chip that opens the choice of roles. */
export function RoleMenu({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  const [open, setOpen] = useState(false);
  const color = notionChip[ROLE_COLOR[role]];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Role: ${ROLE_LABELS[role]}. Change`} className={cn(chipClass, "cursor-pointer", color.chip)}>
          <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", color.dot)} />
          {ROLE_LABELS[role]}
          <CaretDownIcon aria-hidden className="size-2.5 opacity-60" size={10} />
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="min-w-0 w-fit">
        <RoleItems
          value={role}
          onPick={(next) => {
            setOpen(false);
            if (next !== role) onChange(next);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
