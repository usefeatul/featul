"use client"

import React from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"
import { PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import type { Member } from "@/types/team"

/** Workspace members inside a popover, with a tick beside the chosen ones. */
export function MemberList({
  members,
  meId,
  role,
  isSelected,
  onSelect,
  disabled,
}: {
  members: Member[]
  meId: string
  role: "menuitemradio" | "menuitemcheckbox"
  isSelected: (userId: string) => boolean
  onSelect: (member: Member) => void
  disabled?: boolean
}) {
  return (
    <PopoverList className="max-h-64 max-w-72">
      {members.map((member) => {
        const name = member.name || "Unnamed member"
        const selected = isSelected(member.userId)
        return (
          <PopoverListItem
            key={member.userId}
            role={role}
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onSelect(member)}
          >
            <Avatar className="size-5 shrink-0">
              {member.image ? <AvatarImage src={member.image} alt="" /> : null}
              <AvatarFallback className="text-[10px]">{name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 truncate text-sm">{name}</span>
            {member.userId === meId ? <span className="text-xs text-muted-foreground">You</span> : null}
            {selected ? <span className="ml-auto text-xs">✓</span> : null}
          </PopoverListItem>
        )
      })}
    </PopoverList>
  )
}
