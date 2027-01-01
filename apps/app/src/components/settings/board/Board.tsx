"use client"

import React from "react"
import AllowAnonymousToggle from "./AllowAnonymousToggle"
import AllowCommentsToggle from "./AllowCommentsToggle"
import ManageBoards from "./ManageBoards"
import HidePublicMemberIdentityToggle from "./HidePublicMemberIdentityToggle"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import { PropertyList } from "../global/properties"
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain"

/*
 * Settings → Board Settings: what visitors can do on every board, as Notion
 * page properties with their switches at the right edge, then the boards table.
 */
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
  const content = (
    <div className={plainGroupsClass}>
      <PropertyList label="What visitors can do on your boards">
        <AllowAnonymousToggle slug={slug} initialBoards={initialBoards} />
        <AllowCommentsToggle slug={slug} initialBoards={initialBoards} />
        <HidePublicMemberIdentityToggle slug={slug} initialBoards={initialBoards} />
      </PropertyList>
      <ManageBoards slug={slug} plan={plan} initialBoards={initialBoards} />
    </div>
  )
  if (plain) return content
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  )
}
