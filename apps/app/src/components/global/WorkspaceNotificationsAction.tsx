"use client"

import { cn } from "@featul/ui/lib/utils"
import { toolbarItemClass } from "@featul/ui/components/toolbar"
import NotificationsBell from "@/components/subdomain/NotificationsBell"

export default function WorkspaceNotificationsAction({
  className = "",
  side = "right",
  sideOffset,
}: {
  className?: string
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
}) {
  return (
    <NotificationsBell
      linkMode="workspace"
      side={side}
      sideOffset={sideOffset}
      align="end"
      variant="card"
      size="icon-sm"
      className={cn(toolbarItemClass, "px-3", className)}
    />
  )
}
