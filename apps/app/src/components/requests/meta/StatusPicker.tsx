"use client"

import React from "react"
import { Button } from "@featul/ui/components/button"
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import { client } from "@featul/api/client"
import { usePathname } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { getSlugFromPath } from "@/config/nav"
import { cn } from "@featul/ui/lib/utils"
import { Toolbar, toolbarItemClass } from "@featul/ui/components/toolbar"
import { normalizeRoadmapStatus, type RoadmapStatus } from "@/lib/roadmap"
import StatusIcon from "../StatusIcon"

const STATUSES: RoadmapStatus[] = ["pending", "review", "planned", "progress", "completed", "closed"]
type StatusCounts = Record<string, number>

export default function StatusPicker({ postId, value, onChange, className, trigger }: { postId: string; value?: string | null; onChange: (v: RoadmapStatus) => void; className?: string; /** Replaces the default chip. */ trigger?: React.ReactElement }) {
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const pathname = usePathname() || "/"
  const slug = React.useMemo(() => getSlugFromPath(pathname), [pathname])
  const queryClient = useQueryClient()
  const currentStatus = normalizeRoadmapStatus(value || "pending")

  const select = async (v: RoadmapStatus) => {
    if (saving) return
    setSaving(true)
    const prevStatus = normalizeRoadmapStatus(value || "pending")
    const nextStatus = normalizeRoadmapStatus(v)
    try {
      onChange(v)
      setOpen(false)
      if (slug) {
        queryClient.setQueryData<StatusCounts>(["status-counts", slug], (prev) => {
          if (!prev) return prev
          const copy: StatusCounts = { ...prev }
          if (prevStatus && typeof copy[prevStatus] === "number") copy[prevStatus] = Math.max(0, (copy[prevStatus] || 0) - 1)
          copy[nextStatus] = ((copy[nextStatus] || 0) + 1)
          return copy
        })
      }
      await client.board.updatePostMeta.$post({ postId, roadmapStatus: v })
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] })
      if (slug) queryClient.invalidateQueries({ queryKey: ["status-counts", slug] })
    } finally {
      setSaving(false)
    }
  }

  const popover = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            variant="plain"
            size="sm"
            className={cn(
              toolbarItemClass,
              "h-8 gap-1.5 px-2.5 text-xs font-medium",
              className
            )}
          >
            <StatusIcon status={currentStatus} className="size-4" />
            <span className="capitalize">{currentStatus}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent list className="min-w-0 w-fit">
        <PopoverList>
          {STATUSES.map((s) => (
            <PopoverListItem key={s} role="menuitemradio" aria-checked={currentStatus === s} onClick={() => select(s)}>
              <StatusIcon status={s} className="size-4 shrink-0" />
              <span className="text-sm capitalize">{s.replace(/-/g, " ")}</span>
              {currentStatus === s ? <span className="ml-auto text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  )

  if (trigger) return popover
  return (
    <Toolbar variant="plain" size="sm" className="w-fit rounded-lg border-0 bg-black/5 dark:bg-white/5">
      {popover}
    </Toolbar>
  )
}
