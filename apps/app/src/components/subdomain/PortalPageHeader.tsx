"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"

type Section = "feedback" | "roadmap" | "changelog"

function sectionFromPath(pathname: string): Section {
  if (pathname.startsWith("/roadmap")) return "roadmap"
  if (pathname.startsWith("/changelog")) return "changelog"
  return "feedback"
}

const titles: Record<Section, string> = {
  feedback: "Feedback",
  roadmap: "Roadmap",
  changelog: "Changelog",
}

/** The section's heading, as a Notion page title. On phones the folder tab already names the page, so the title is for screen readers only. */
export function PortalPageHeader({ actions }: { actions?: React.ReactNode }) {
  const pathname = usePathname() || "/"
  const title = titles[sectionFromPath(pathname)]

  return (
    <div className={cn("mb-5 flex min-w-0 flex-wrap items-end gap-x-6 gap-y-3", actions ? "max-md:mb-4" : "max-md:mb-0", notion.font)}>
      <div className="w-full min-w-0 max-md:sr-only sm:w-auto sm:flex-1">
        <h1 className={cn("m-0 text-[32px] font-bold leading-10 tracking-[-0.02em] sm:text-[40px] sm:leading-12", notion.text)}>{title}</h1>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1 pb-0.5 max-sm:-ml-2">{actions}</div> : null}
    </div>
  )
}
