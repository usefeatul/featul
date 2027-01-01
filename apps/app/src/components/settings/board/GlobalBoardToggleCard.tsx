"use client"

import React from "react"
import { Switch } from "@featul/ui/components/switch"
import {
  useGlobalBoardToggle,
  type FeedbackBoardSettings,
  type ToggleKey,
  type ToggleSuccessMessage,
} from "@/hooks/useGlobalBoardToggle"
import SectionCard from "../global/SectionCard"
import SettingRow from "../global/row"
import { useSettingsPlain } from "../global/plain"

type GlobalBoardToggleCardProps = {
  slug: string
  initialBoards?: FeedbackBoardSettings[]
  toggleKey: ToggleKey
  title: string
  description: string
  switchLabel: string
  /** The row's label in the settings window, where the toggles share one group. */
  rowLabel: string
  ariaLabel: string
  successMessage?: ToggleSuccessMessage
}

export default function GlobalBoardToggleCard({
  slug,
  initialBoards,
  toggleKey,
  title,
  description,
  switchLabel,
  rowLabel,
  ariaLabel,
  successMessage,
}: GlobalBoardToggleCardProps) {
  const plain = useSettingsPlain()
  const { value, onToggle } = useGlobalBoardToggle(
    slug,
    toggleKey,
    successMessage,
    initialBoards
  )

  if (plain) {
    return (
      <SettingRow label={rowLabel} description={description}>
        <Switch checked={value} onCheckedChange={onToggle} aria-label={ariaLabel} />
      </SettingRow>
    )
  }

  return (
    <SectionCard title={title}>
      <div className="-my-4">
        <SettingRow label={switchLabel} description={description}>
          <Switch checked={value} onCheckedChange={onToggle} aria-label={ariaLabel} />
        </SettingRow>
      </div>
    </SectionCard>
  )
}
