"use client"

import React from "react"
import { toast } from "sonner"
import { cn } from "@featul/ui/lib/utils"
import { RssFeedIcon } from "@/components/global/icons"
import { notion } from "@/components/requests/page/notion"
import { PropertyRow, propertyActionClass, propertyTextClass } from "../global/properties"

/** The changelog's RSS feed row: the feed's address, with Copy at the right edge. */
export default function ChangelogRssFeed({ host }: { host: string }) {
  const feedUrl = `https://${host}/changelog/feed.xml`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl)
      toast.success("Feed address copied")
    } catch {
      toast.error("Couldn't copy the feed address")
    }
  }
  return (
    <PropertyRow
      icon={RssFeedIcon}
      label="RSS feed"
      action={
        <button type="button" onClick={() => void copy()} className={propertyActionClass}>
          Copy
        </button>
      }
    >
      <a
        href={feedUrl}
        target="_blank"
        rel="noreferrer"
        title={feedUrl}
        className={cn(propertyTextClass, "min-w-0 truncate font-mono text-[12.5px]", notion.link)}
      >
        {feedUrl.replace(/^https:\/\//, "")}
      </a>
    </PropertyRow>
  )
}
