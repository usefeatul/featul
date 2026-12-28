"use client"

import type { FC } from "react"
import {
  PlannedIcon,
  ProgressIcon,
  ReviewIcon as ReviewingIcon,
  CompletedIcon,
  PendingIcon,
  ClosedIcon,
} from "@/components/global/icons";






/** `mono` draws the icon in the surrounding text colour, for tinted pills. */
export default function StatusIcon({ status, className = "", mono = false }: { status?: string; className?: string; mono?: boolean }) {
  const s = (status || "").toLowerCase()
  const map: Record<string, FC<{ className?: string; color?: string }>> = {
    planned: PlannedIcon,
    progress: ProgressIcon,
    review: ReviewingIcon,
    completed: CompletedIcon,
    pending: PendingIcon,
    closed: ClosedIcon
  }
  const Icon = map[s] || PendingIcon
  return <Icon className={className} color={mono ? "currentColor" : undefined} />
}

