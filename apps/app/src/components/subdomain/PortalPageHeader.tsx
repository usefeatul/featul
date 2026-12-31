"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"
import { usePortalData } from "./PortalDataProvider"

type Section = "feedback" | "roadmap" | "changelog"

function sectionFromPath(pathname: string): Section {
  if (pathname.startsWith("/roadmap")) return "roadmap"
  if (pathname.startsWith("/changelog")) return "changelog"
  return "feedback"
}

const copy: Record<Section, { title: string; description: (name: string) => string }> = {
  feedback: {
    title: "Feedback",
    description: (name) => `Share ideas, vote on what matters to you, and follow along as ${name} builds.`,
  },
  roadmap: {
    title: "Roadmap",
    description: () => "What's planned, what's in progress, and what recently shipped.",
  },
  changelog: {
    title: "Changelog",
    description: (name) => `New features, improvements and fixes in ${name}.`,
  },
}

/** The section's heading, as a Notion page title, with its one-liner below. */
export function PortalPageHeader({ actions }: { actions?: React.ReactNode }) {
  const pathname = usePathname() || "/"
  const data = usePortalData()
  const { title, description } = copy[sectionFromPath(pathname)]

  return (
    <div className={cn("mb-5 flex min-w-0 flex-wrap items-end gap-x-6 gap-y-3", notion.font)}>
      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
        <h1 className={cn("m-0 text-[32px] font-bold leading-10 tracking-[-0.02em] sm:text-[40px] sm:leading-12", notion.text)}>{title}</h1>
        <p className={cn("mt-1.5 text-[15px] leading-[22px]", notion.label)}>{description(data.workspaceName)}</p>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1 pb-0.5 max-sm:-ml-2">{actions}</div> : null}
    </div>
  )
}
