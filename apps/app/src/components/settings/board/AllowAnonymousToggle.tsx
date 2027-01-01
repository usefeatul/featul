"use client"

import React from "react"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import { AnonymousIcon } from "@/components/global/icons"
import GlobalBoardToggleCard from "./GlobalBoardToggleCard"

export default function AllowAnonymousToggle({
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
      toggleKey="allowAnonymous"
      icon={AnonymousIcon}
      label="Anonymous posts"
      onText="Visitors can post without signing in"
      offText="Visitors sign in to post"
      ariaLabel="Allow anonymous posts"
      successMessage={(enabled) =>
        enabled
          ? "Anonymous submissions enabled."
          : "Anonymous submissions disabled."
      }
    />
  )
}
