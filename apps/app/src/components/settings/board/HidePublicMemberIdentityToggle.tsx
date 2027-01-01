"use client"

import React from "react"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import { MemberIcon } from "@/components/global/icons"
import GlobalBoardToggleCard from "./GlobalBoardToggleCard"

export default function HidePublicMemberIdentityToggle({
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
      toggleKey="hidePublicMemberIdentity"
      icon={MemberIcon}
      label="Hide names"
      onText="Members show as Member on the public site"
      offText="Members show by name on the public site"
      ariaLabel="Hide member names on the public site"
      successMessage={(enabled) =>
        enabled
          ? "Public member names hidden."
          : "Public member names visible."
      }
    />
  )
}
