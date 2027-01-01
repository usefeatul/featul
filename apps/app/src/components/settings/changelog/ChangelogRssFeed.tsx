"use client"

import React from "react"
import CopyValueButton from "@/components/settings/domain/CopyValueButton"
import SectionCard from "../global/SectionCard"
import { workspaceHost } from "@/config/domain"
import { Button } from "@featul/ui/components/button"
import { cn } from "@featul/ui/lib/utils"
import { toast } from "sonner"
import { notion } from "@/components/requests/page/notion"
import SettingRow from "../global/row"
import { useSettingsPlain } from "../global/plain"

function publicChangelogFeedUrl(slug: string, customDomain?: string | null) {
  const host = customDomain?.trim()
  if (host) return `https://${host}/changelog/feed.xml`
  return `https://${workspaceHost(slug)}/changelog/feed.xml`
}

export default function ChangelogRssFeed({
  slug,
  customDomain,
}: {
  slug: string
  customDomain?: string | null
}) {
  const feedUrl = publicChangelogFeedUrl(slug, customDomain)
  const plain = useSettingsPlain()

  if (plain) {
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(feedUrl)
        toast.success("Copied")
      } catch {
        toast.error("Failed to copy")
      }
    }
    return (
      <SectionCard title="RSS feed">
        <SettingRow
          label="Feed address"
          description={
            <span className={cn("block truncate font-mono text-xs", notion.faint)} title={feedUrl}>
              {feedUrl}
            </span>
          }
        >
          <Button type="button" variant="outline" onClick={() => void copy()}>
            Copy
          </Button>
        </SettingRow>
      </SectionCard>
    )
  }

  return (
    <SectionCard
      title="RSS feed"
      description="Share this feed so customers can follow your changelog in any RSS reader."
    >
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate text-xs text-foreground">
          {feedUrl}
        </code>
        <CopyValueButton value={feedUrl} label="RSS feed URL" />
      </div>
    </SectionCard>
  )
}
