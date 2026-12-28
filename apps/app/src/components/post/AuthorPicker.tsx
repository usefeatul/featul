"use client"

import React, { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover"
import { cn } from "@featul/ui/lib/utils"
import type { Member } from "@/types/team"

interface AuthorPickerProps {
  members: Member[]
  selectedId: string
  meId: string
  onSelect: (member: Member) => void
  authorName: string
  /** The avatar, name and label that open the list. */
  children: React.ReactNode
}

/** Makes the author row one button: pick which member the post is from. */
export function AuthorPicker({ members, selectedId, meId, onSelect, authorName, children }: AuthorPickerProps) {
  const [open, setOpen] = useState(false)

  return (
    // Modal, so the list can scroll while the dialog underneath has scrolling locked.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Posting as ${authorName}. Choose another team member`}
          title="Post as another team member"
          className={cn(
            "control-radius -ml-1.5 inline-flex h-8 min-w-0 cursor-pointer items-center gap-2 rounded-lg pl-1.5 pr-2.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5",
            open && "bg-black/5 dark:bg-white/5",
          )}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" list>
        <PopoverList className="max-h-64 max-w-72">
          {members.map((member) => {
            const name = member.name || "Unnamed member"
            const selected = member.userId === selectedId
            return (
              <PopoverListItem
                key={member.userId}
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onSelect(member)
                  setOpen(false)
                }}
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
      </PopoverContent>
    </Popover>
  )
}
