"use client"

import React from "react"
import { Switch } from "@featul/ui/components/switch"
import {
  useGlobalBoardToggle,
  type FeedbackBoardSettings,
  type ToggleKey,
  type ToggleSuccessMessage,
} from "@/hooks/useGlobalBoardToggle"
import { PropertyMuted, PropertyRow } from "../global/properties"

type GlobalBoardToggleCardProps = {
  slug: string
  initialBoards?: FeedbackBoardSettings[]
  toggleKey: ToggleKey
  icon: React.ComponentType<{ className?: string }>
  label: string
  /** What visitors get while the switch is on. */
  onText: string
  /** What visitors get while it's off. */
  offText: string
  ariaLabel: string
  successMessage?: ToggleSuccessMessage
}

/** A setting every board shares, as a property row with its switch at the right edge. */
export default function GlobalBoardToggleCard({
  slug,
  initialBoards,
  toggleKey,
  icon,
  label,
  onText,
  offText,
  ariaLabel,
  successMessage,
}: GlobalBoardToggleCardProps) {
  const { value, onToggle } = useGlobalBoardToggle(slug, toggleKey, successMessage, initialBoards)
  return (
    <PropertyRow
      icon={icon}
      label={label}
      action={<Switch checked={value} onCheckedChange={onToggle} aria-label={ariaLabel} />}
    >
      <PropertyMuted>{value ? onText : offText}</PropertyMuted>
    </PropertyRow>
  )
}
