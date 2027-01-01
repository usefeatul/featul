"use client"

import * as React from "react"
import { Switch } from "@featul/ui/components/switch"
import { cn } from "@featul/ui/lib/utils"
import StatusIcon from "@/components/requests/StatusIcon"
import { MailIcon } from "@/components/global/icons"
import { CommentPropIcon, LinkPropIcon, TagsPropIcon, VotesPropIcon } from "@/components/requests/page/icons"
import { notion, notionChip, tagColor } from "@/components/requests/page/notion"
import type { MergePreview, MergePreviewSide } from "@featul/api/post/merge"

/** What the check step knows before the preview arrives: the picked row's own data. */
export type MergeSideStub = Pick<MergePreviewSide, "id" | "title" | "upvotes" | "roadmapStatus" | "isPrivate" | "comments">

export const chipClass = "inline-flex h-5 shrink-0 items-center rounded-[4px] px-1.5 text-xs leading-none"

/** Icons on the 20px lane, words on the 48px lane, numbers on the right: the pick step's rows. */
export const rowClass = "flex h-[34px] items-center gap-3 rounded-[8px] px-2.5 text-sm"

export function Votes({ children }: { children: React.ReactNode }) {
  return <span className="w-24 shrink-0 whitespace-nowrap text-right text-sm tabular-nums text-muted-foreground">{children}</span>
}

export function Property({ icon: Icon, label, children }: { icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) {
  return (
    <div className={rowClass}>
      <Icon className={cn("size-4 shrink-0", notion.icon)} />
      <span className="w-28 shrink-0 text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-foreground">{children}</div>
    </div>
  )
}

export const Muted = ({ children }: { children: React.ReactNode }) => <span className="truncate text-muted-foreground">{children}</span>

export function MergeCheck({
  closes,
  stays,
  preview,
  overlap,
  canSwap,
  onSwap,
  notify,
  onNotifyChange,
}: {
  closes: MergeSideStub | MergePreviewSide
  stays: MergeSideStub | MergePreviewSide
  preview: MergePreview | null
  overlap: number
  canSwap: boolean
  onSwap: () => void
  notify: boolean
  onNotifyChange: (next: boolean) => void
}) {
  const full = preview ? { closes: closes as MergePreviewSide, stays: stays as MergePreviewSide } : null
  const total = Math.max(0, stays.upvotes + closes.upvotes - overlap)
  const newVotes = Math.max(0, closes.upvotes - overlap)
  const newTags = full ? full.closes.tags.filter((t) => !full.stays.tags.some((s) => s.id === t.id)) : []
  const canEmail = !!full && !stays.isPrivate && full.closes.recipients > 0

  return (
    <div className="flex flex-col">
      <div className="px-2.5 py-1.5">
        <div className={rowClass}>
          <StatusIcon status={closes.roadmapStatus || "pending"} className="size-4 shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{closes.title}</span>
          <span className={cn(chipClass, notionChip.gray.chip)}>Closes</span>
          <Votes>{closes.upvotes}</Votes>
        </div>
        <div className="flex h-6 items-center gap-3 px-2.5 text-xs text-muted-foreground">
          <span aria-hidden className="flex size-4 shrink-0 justify-center">↓</span>
          <span className="flex-1">goes into</span>
          {canSwap ? (
            <button type="button" onClick={onSwap} className="cursor-pointer rounded-[4px] px-1 text-[#5B97BD] hover:underline">
              Swap
            </button>
          ) : null}
        </div>
        <div className={cn(rowClass, "bg-muted")}>
          <StatusIcon status={stays.roadmapStatus || "pending"} className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate font-medium text-foreground">{stays.title}</span>
          <span className={cn(chipClass, notionChip.green.chip)}>Stays</span>
          <Votes>
            {stays.upvotes} → {full ? <span className="text-foreground">{total}</span> : "…"}
          </Votes>
        </div>
      </div>

      <div className="border-t border-border/60 px-2.5 py-1.5">
        <Property icon={VotesPropIcon} label="Voters">
          {full ? (
            <>
              <span className="shrink-0">{newVotes} new</span>
              {overlap > 0 ? <Muted>· {overlap} voted on both, counted once</Muted> : null}
            </>
          ) : (
            <Muted>…</Muted>
          )}
        </Property>
        <Property icon={CommentPropIcon} label="Comments">
          {closes.comments > 0 ? <span>{closes.comments} move over</span> : <Muted>None to move</Muted>}
        </Property>
        <Property icon={TagsPropIcon} label="Tags">
          {full ? (
            full.stays.tags.length + newTags.length > 0 ? (
              <>
                {full.stays.tags.map((t) => (
                  <span key={t.id} className={cn(chipClass, "max-w-32 truncate", notionChip[tagColor(t.slug)].chip)}>{t.name}</span>
                ))}
                {newTags.map((t) => (
                  <span key={t.id} className={cn(chipClass, "max-w-32 truncate", notionChip.green.chip)}>+ {t.name}</span>
                ))}
              </>
            ) : (
              <Muted>None</Muted>
            )
          ) : (
            <Muted>…</Muted>
          )}
        </Property>
        <Property icon={LinkPropIcon} label="Old link">
          <span className="truncate">Sends people here</span>
        </Property>
        <Property icon={MailIcon} label="Tell voters">
          {!full ? (
            <Muted>…</Muted>
          ) : stays.isPrivate ? (
            <Muted>Team only, nobody outside to email</Muted>
          ) : full.closes.recipients === 0 ? (
            <Muted>Nobody to email</Muted>
          ) : (
            <span className="truncate">
              Email the {full.closes.recipients} {full.closes.recipients === 1 ? "person" : "people"} who follow it
            </span>
          )}
          <Switch
            size="sm"
            className="ml-auto"
            checked={canEmail && notify}
            disabled={!canEmail}
            onCheckedChange={(next: boolean) => onNotifyChange(next)}
            aria-label="Email the people who follow the closed request"
          />
        </Property>
      </div>
    </div>
  )
}
