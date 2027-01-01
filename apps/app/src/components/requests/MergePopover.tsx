"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@featul/ui/components/button"
import { CommandDialog, CommandInput, CommandList, CommandGroup, CommandItem } from "@featul/ui/components/command"
import { toolbarItemClass } from "@featul/ui/components/toolbar"
import { cn } from "@featul/ui/lib/utils"
import { ChevronLeftIcon, LockIcon, MergeIcon, SearchIcon } from "@/components/global/icons"
import StatusIcon from "@/components/requests/StatusIcon"
import { ActionTooltip } from "@/components/global/ActionTooltip"
import { client } from "@featul/api/client"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog"
import { toast } from "sonner"
import { readApiErrorMessage } from "@/hooks/postApiError"
import type { MergePreview } from "@featul/api/post/merge"
import { MergeCheck, type MergeSideStub } from "./MergeCheck"
import { useUnmerge } from "./Unmerge"

type MergeCandidate = {
  id: string
  title: string
  slug: string
  upvotes: number | null
  commentCount: number | null
  roadmapStatus: string | null
  isPrivate: boolean
  boardName: string
}

type CurrentSummary = {
  id: string
  title: string
  isPrivate: boolean
  upvotes: number
  roadmapStatus: string | null
  commentCount: number
}

type CandidatesResponse = {
  candidates?: MergeCandidate[]
  mostVoted?: MergeCandidate[]
  current?: CurrentSummary
}

export interface MergePopoverProps {
  postId: string
  workspaceSlug: string
  className?: string
  /** Opened from elsewhere, such as the Merged property's card. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Leave out the toolbar button when something else opens the window. */
  hideTrigger?: boolean
}

// The search palette's lanes: icons 20px from the edge, words at 48px, numbers on the right.
const rowClass =
  "group my-0 h-[34px] shrink-0 gap-3 rounded-[8px]! px-2.5 py-0 text-foreground hover:bg-muted hover:text-foreground aria-selected:bg-muted aria-selected:text-foreground data-[disabled=true]:opacity-100"
const groupClass =
  "[&_[cmdk-group-heading]]:flex [&_[cmdk-group-heading]]:h-7 [&_[cmdk-group-heading]]:items-center [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
const kbdClass =
  "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[7px] border border-border bg-muted px-[7px] font-heading text-[11px] leading-none text-foreground"
const footerClass = "flex h-[46px] items-center justify-between gap-3 border-t border-foreground/10 bg-shell px-5 text-sm text-muted-foreground"

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}

function toStub(row: MergeCandidate): MergeSideStub {
  return {
    id: row.id,
    title: row.title,
    upvotes: Math.max(0, Number(row.upvotes) || 0),
    comments: Number(row.commentCount) || 0,
    roadmapStatus: row.roadmapStatus,
    isPrivate: row.isPrivate,
  }
}

async function fetchPreview(postId: string, otherPostId: string) {
  const res = await client.post.mergePreview.$get({ postId, otherPostId })
  if (!res.ok) throw new Error(await readApiErrorMessage(res, "Couldn't check this merge"))
  const body = (await res.json().catch(() => null)) as { preview?: MergePreview } | null
  if (!body?.preview) throw new Error("Couldn't check this merge")
  return body.preview
}

const previewKey = (postId: string, otherId: string) => ["merge-preview", postId, otherId] as const

export function MergePopover({ postId, workspaceSlug, className, open: openProp, onOpenChange: onOpenProp, hideTrigger }: MergePopoverProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { unmerge } = useUnmerge()
  const [ownOpen, setOwnOpen] = React.useState(false)
  const open = openProp ?? ownOpen
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOwnOpen(next)
      onOpenProp?.(next)
    },
    [openProp, onOpenProp],
  )
  const [query, setQuery] = React.useState("")
  const [picked, setPicked] = React.useState<MergeCandidate | null>(null)
  // Which request stays: this one by default, since it is the one open.
  const [keep, setKeep] = React.useState<"current" | "other">("current")
  const [notify, setNotify] = React.useState(true)
  const [merging, setMerging] = React.useState(false)
  const search = useDebounced(query.trim(), 150)

  const { data, isFetching } = useQuery({
    queryKey: ["merge-candidates", postId, search],
    // The first list loads with the page, so the window opens with it already there.
    enabled: open || search === "",
    queryFn: async () => {
      const res = await client.post.searchMergeCandidates.$get({ postId, query: search, excludeSelf: true })
      if (!res.ok) throw new Error(await readApiErrorMessage(res, "Couldn't search requests"))
      return ((await res.json().catch(() => null)) as CandidatesResponse | null) ?? {}
    },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })

  const { data: preview, error: previewError } = useQuery({
    queryKey: previewKey(postId, picked?.id ?? ""),
    enabled: open && !!picked,
    queryFn: () => fetchPreview(postId, picked!.id),
    staleTime: 30_000,
    retry: false,
  })

  // Checks start before the click: on hover, and for the top rows as soon as the list shows.
  const prefetch = React.useCallback(
    (otherId: string) => {
      void queryClient.prefetchQuery({ queryKey: previewKey(postId, otherId), queryFn: () => fetchPreview(postId, otherId), staleTime: 30_000 })
    },
    [queryClient, postId],
  )

  React.useEffect(() => {
    if (!previewError) return
    toast.error(previewError.message)
    setPicked(null)
  }, [previewError])

  const current = data?.current
  const currentPrivate = preview?.current.isPrivate ?? current?.isPrivate ?? false
  const currentStub: MergeSideStub | null =
    preview?.current ??
    (current
      ? { id: current.id, title: current.title, upvotes: current.upvotes, comments: current.commentCount, roadmapStatus: current.roadmapStatus, isPrivate: current.isPrivate }
      : null)
  const otherStub: MergeSideStub | null = preview?.other ?? (picked ? toStub(picked) : null)
  // Comments move with a merge, so a team-only request can't close into a public one.
  const locked = (row: MergeCandidate) => row.isPrivate && !currentPrivate
  const canSwap = !!otherStub && !(currentPrivate && !otherStub.isPrivate)

  const stays = keep === "current" ? currentStub : otherStub
  const closes = keep === "current" ? otherStub : currentStub

  function reset() {
    setQuery("")
    setPicked(null)
    setKeep("current")
    setNotify(true)
  }

  function onOpenChange(next: boolean) {
    if (merging) return
    setOpen(next)
    if (!next) reset()
  }

  function pick(row: MergeCandidate) {
    if (locked(row)) return
    setKeep("current")
    setNotify(true)
    setPicked(row)
  }

  async function merge() {
    if (!picked || !preview || merging) return
    const source = keep === "current" ? preview.other : preview.current
    const target = keep === "current" ? preview.current : preview.other
    const notifyVoters = notify && !target.isPrivate && source.recipients > 0
    setMerging(true)
    try {
      const res = await client.post.merge.$post({
        postId: source.id,
        targetPostId: target.id,
        mergeType: keep === "current" ? "merge_here" : "merge_into",
        notifyVoters,
      })
      if (!res.ok) {
        toast.error(await readApiErrorMessage(res, "Couldn't merge these requests"))
        return
      }
      captureAnalyticsEvent(analyticsEvents.postsMerged, {
        post_id: source.id,
        target_post_id: target.id,
        merge_type: keep === "current" ? "merge_here" : "merge_into",
        notify_voters: notifyVoters,
      })
      // Undo puts it all back without a check: the person just saw what moved.
      const backTo = keep === "other" ? source.slug : null
      toast.success(`Merged into ${target.title}`, {
        duration: 8000,
        action: {
          label: "Undo",
          onClick: () =>
            void unmerge(source.id, {
              after: backTo ? () => router.push(`/workspaces/${workspaceSlug}/requests/${backTo}`) : undefined,
            }),
        },
      })
      void queryClient.invalidateQueries({ queryKey: ["merge-candidates", postId] })
      queryClient.removeQueries({ queryKey: ["merge-preview", postId] })
      setOpen(false)
      reset()
      if (keep === "current") router.refresh()
      else router.push(`/workspaces/${workspaceSlug}/requests/${target.slug}`)
    } finally {
      setMerging(false)
    }
  }

  // Return merges from the check step, unless a control there has focus and takes it itself.
  React.useEffect(() => {
    if (!open || !picked) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || e.isComposing) return
      const el = document.activeElement
      if (el instanceof HTMLButtonElement || el?.getAttribute("role") === "switch") return
      e.preventDefault()
      void merge()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  })

  const enterKey = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "Return" : "Enter"
  const candidates = data?.candidates ?? []
  const mostVoted = data?.mostVoted ?? []
  const searching = search.length > 0

  React.useEffect(() => {
    if (!open || picked) return
    const top = (candidates.length > 0 ? candidates : mostVoted).filter((row) => !locked(row)).slice(0, 3)
    for (const row of top) prefetch(row.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, picked, data, prefetch])

  const renderRow = (row: MergeCandidate) => {
    const isLocked = locked(row)
    return (
      <CommandItem
        key={row.id}
        value={row.id}
        disabled={isLocked}
        onSelect={() => pick(row)}
        onPointerEnter={isLocked ? undefined : () => prefetch(row.id)}
        className={rowClass}
      >
        {isLocked ? (
          <LockIcon className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <StatusIcon status={row.roadmapStatus || "pending"} className="size-4 shrink-0" />
        )}
        <span className={cn("min-w-0 truncate", isLocked && "text-muted-foreground")}>{row.title}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {isLocked ? "Team only, can't go into a public request" : row.boardName}
        </span>
        <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">{Math.max(0, Number(row.upvotes) || 0)}</span>
      </CommandItem>
    )
  }

  const heading = (label: string, votes: boolean) => (
    <span className="flex w-full items-center justify-between">
      <span>{label}</span>
      {votes ? <span className="font-normal">Votes</span> : null}
    </span>
  )

  const pickFooter = (
    <div className={footerClass}>
      <span className="min-w-0 truncate">Nothing moves until you confirm</span>
      <span className="flex shrink-0 items-center gap-1.5">
        <kbd className={kbdClass}>{enterKey}</kbd>
        <span>Check merge</span>
      </span>
    </div>
  )

  const checkFooter = (
    <div className={footerClass}>
      <span className="min-w-0 truncate">The closed request is archived, not deleted</span>
      <span className="flex shrink-0 items-center gap-1">
        <Button type="button" variant="plain" size="sm" className="bg-transparent dark:bg-transparent" onClick={() => setPicked(null)} disabled={merging}>
          Back
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => void merge()} disabled={!preview || merging} className="gap-2">
          {merging ? "Merging…" : "Merge"}
          <span aria-hidden className="opacity-60">↵</span>
        </Button>
      </span>
    </div>
  )

  return (
    <>
      {hideTrigger ? null : (
      <ActionTooltip label="Merge">
        <Button
          type="button"
          variant="plain"
          size="icon-sm"
          className={className || toolbarItemClass}
          aria-label="Merge"
          onClick={() => setOpen(true)}
        >
          <MergeIcon className="size-[18px]" />
        </Button>
      </ActionTooltip>
      )}

      <CommandDialog
        open={open}
        onOpenChange={onOpenChange}
        width="search"
        shouldFilter={false}
        contentClassName="p-0"
        icon={
          picked ? (
            <ActionTooltip label="Back">
              <button
                type="button"
                aria-label="Back"
                onClick={() => setPicked(null)}
                className="-ml-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-[5px] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ChevronLeftIcon className="size-3.5" />
              </button>
            </ActionTooltip>
          ) : (
            <MergeIcon className="size-3.5 opacity-80" />
          )
        }
        title={
          picked ? (
            "Check merge"
          ) : (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0">Merge</span>
              {current?.title ? <span className="max-w-[360px] truncate text-muted-foreground">{current.title}</span> : null}
            </span>
          )
        }
        footer={picked ? checkFooter : pickFooter}
      >
        {picked && stays && closes ? (
          <MergeCheck
            closes={closes}
            stays={stays}
            preview={preview ?? null}
            overlap={preview?.overlap ?? 0}
            canSwap={canSwap}
            onSwap={() => setKeep((k) => (k === "current" ? "other" : "current"))}
            notify={notify}
            onNotifyChange={setNotify}
          />
        ) : picked ? (
          <div className="h-[120px]" />
        ) : (
          <>
            <div className="flex h-11 items-center gap-3 border-b border-border/60 px-5">
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
              <CommandInput
                value={query}
                onValueChange={setQuery}
                placeholder="Find the duplicate…"
                aria-label="Find the duplicate"
                showIcon={false}
                wrapperClassName="h-11 flex-1 px-0"
                className="h-11 px-0 text-sm"
              />
            </div>
            <div className="py-1.5">
              <CommandList className="scrollbar-hide max-h-[min(55vh,420px)] px-2.5">
                {searching ? (
                  candidates.length > 0 ? (
                    <CommandGroup heading={heading("Results", true)} className={groupClass}>
                      {candidates.map(renderRow)}
                    </CommandGroup>
                  ) : null
                ) : (
                  <>
                    {candidates.length > 0 ? (
                      <CommandGroup heading={heading("Looks the same", true)} className={groupClass}>
                        {candidates.map(renderRow)}
                      </CommandGroup>
                    ) : null}
                    {mostVoted.length > 0 ? (
                      <CommandGroup heading={heading("Most voted", candidates.length === 0)} className={groupClass}>
                        {mostVoted.map(renderRow)}
                      </CommandGroup>
                    ) : null}
                  </>
                )}
                {data && candidates.length === 0 && mostVoted.length === 0 && !isFetching ? (
                  <div className="flex h-[34px] items-center px-2.5 text-sm text-muted-foreground">
                    {searching ? "No requests match" : "No other open requests yet"}
                  </div>
                ) : null}
              </CommandList>
            </div>
          </>
        )}
      </CommandDialog>
    </>
  )
}
