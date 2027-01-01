"use client"

import React from "react"
import RoadmapVisibility from "./RoadmapVisibility"
import ManageTags, { type FeedbackTag } from "./ManageTags"
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle"
import { PropertyList } from "../global/properties"
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain"

/*
 * Settings → Feedback: the roadmap switch as a Notion page property, like
 * Help Center, then the tags table.
 */
export default function FeedbackSection({
  slug,
  plan,
  initialBoards,
  initialTags,
}: {
  slug: string
  plan?: string
  initialBoards?: FeedbackBoardSettings[]
  initialTags?: FeedbackTag[]
}) {
  const plain = useSettingsPlain()
  const content = (
    <div className={plainGroupsClass}>
      <PropertyList label="Feedback settings">
        <RoadmapVisibility slug={slug} initialBoards={initialBoards} />
      </PropertyList>
      <ManageTags slug={slug} plan={plan} initialTags={initialTags} />
    </div>
  )
  if (plain) return content
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  )
}
