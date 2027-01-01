"use client"

import React from "react"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import { CommentsIcon } from "@/components/global/icons"
import GlobalBoardToggleCard from "./GlobalBoardToggleCard"

export default function AllowCommentsToggle({
  slug,
  initialBoards,
}: {
  slug: string
  initialBoards?: FeedbackBoardSettings[]
}) {
  return (
    <GlobalBoardToggleCard
      slug={slug}
      initialBoards={initialBoards}
      toggleKey="allowComments"
      icon={CommentsIcon}
      label="Comments"
      onText="Visitors can comment on requests"
      offText="Comments are turned off"
      ariaLabel="Allow comments"
      successMessage={(enabled) =>
        enabled ? "Comments enabled." : "Comments disabled."
      }
    />
  )
}
