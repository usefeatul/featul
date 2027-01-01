"use client"

import React from "react"
import AllowAnonymousToggle from "./AllowAnonymousToggle"
import AllowCommentsToggle from "./AllowCommentsToggle"
import ManageBoards from "./ManageBoards"
import HidePublicMemberIdentityToggle from "./HidePublicMemberIdentityToggle"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import SectionCard from "../global/SectionCard"
import { plainGroupsClass, useSettingsPlain } from "../global/plain"

export default function BoardSettings({
  slug,
  plan,
  initialBoards,
}: {
  slug: string
  plan?: string
  initialBoards?: FeedbackBoardSettings[]
}) {
  const plain = useSettingsPlain()
  if (plain) {
    return (
      <div className={plainGroupsClass}>
        <SectionCard title="Public site" description="What visitors can do on your boards.">
          <AllowAnonymousToggle slug={slug} initialBoards={initialBoards} />
          <AllowCommentsToggle slug={slug} initialBoards={initialBoards} />
          <HidePublicMemberIdentityToggle slug={slug} initialBoards={initialBoards} />
        </SectionCard>
        <ManageBoards slug={slug} plan={plan} initialBoards={initialBoards} />
      </div>
    )
  }
  return (
    <div className="space-y-8">
      <AllowAnonymousToggle slug={slug} initialBoards={initialBoards} />
      <AllowCommentsToggle slug={slug} initialBoards={initialBoards} />
      <HidePublicMemberIdentityToggle slug={slug} initialBoards={initialBoards} />
      <ManageBoards slug={slug} plan={plan} initialBoards={initialBoards} />
    </div>
  )
}
