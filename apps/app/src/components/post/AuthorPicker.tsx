"use client"

import React, { useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover"
import { cn } from "@featul/ui/lib/utils"
import { MemberList } from "@/components/global/MemberList"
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
        <MemberList
          members={members}
          meId={meId}
          role="menuitemradio"
          isSelected={(userId) => userId === selectedId}
          onSelect={(member) => {
            onSelect(member)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
