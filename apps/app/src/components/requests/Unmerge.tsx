"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@featul/ui/components/button"
import { CommandDialog } from "@featul/ui/components/command"
import { Switch } from "@featul/ui/components/switch"
import { cn } from "@featul/ui/lib/utils"
import { client } from "@featul/api/client"
import type { UnmergePreview } from "@featul/api/post/unmerge"
import StatusIcon from "@/components/requests/StatusIcon"
import { MailIcon, MergeIcon } from "@/components/global/icons"
import { CommentPropIcon, LinkPropIcon, TagsPropIcon, VotesPropIcon } from "@/components/requests/page/icons"
import { notionChip } from "@/components/requests/page/notion"
import { readApiErrorMessage } from "@/hooks/postApiError"
import { chipClass, Muted, Property, rowClass, Votes } from "./MergeCheck"

const footerClass = "flex h-[46px] items-center justify-between gap-3 border-t border-foreground/10 bg-shell px-5 text-sm text-muted-foreground"

async function fetchUnmergePreview(postId: string) {
  const res = await client.post.unmergePreview.$get({ postId })
  if (!res.ok) throw new Error(await readApiErrorMessage(res, "Couldn't check this unmerge"))
  const body = (await res.json().catch(() => null)) as { preview?: UnmergePreview } | null
  if (!body?.preview) throw new Error("Couldn't check this unmerge")
  return body.preview
}

const previewKey = (postId: string) => ["unmerge-preview", postId] as const

/**
 * Puts a merge back. `postId` is the closed request. Without a check, for the Undo right after a
 * merge: the person just saw what moved.
 */
export function useUnmerge() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [pending, setPending] = React.useState(false)

  const unmerge = React.useCallback(
    async (postId: string, options: { notifyVoters?: boolean; after?: (slug: string) => void } = {}) => {
      setPending(true)
      try {
        const res = await client.post.unmerge.$post({ postId, notifyVoters: options.notifyVoters ?? false })
        if (!res.ok) {
          toast.error(await readApiErrorMessage(res, "Couldn't unmerge this request"))
          return false
        }
        const body = (await res.json().catch(() => null)) as { source?: { slug: string; title: string } } | null
        toast.success(body?.source?.title ? `${body.source.title} is open again` : "Unmerged")
        queryClient.removeQueries({ queryKey: previewKey(postId) })
        void queryClient.invalidateQueries({ queryKey: ["merge-candidates"] })
        if (options.after && body?.source?.slug) options.after(body.source.slug)
        else router.refresh()
        return true
      } finally {
        setPending(false)
      }
    },
    [queryClient, router],
  )

  return { unmerge, pending }
}

/** Starts loading the check before the window opens, so it draws at once. */
export function usePrefetchUnmerge() {
  const queryClient = useQueryClient()
  return React.useCallback(
    (postId: string) => {
      void queryClient.prefetchQuery({ queryKey: previewKey(postId), queryFn: () => fetchUnmergePreview(postId), staleTime: 30_000 })
    },
    [queryClient],
  )
}

/** The Check unmerge window, in the merge window's shell. */
export function UnmergeDialog({
  postId,
  open,
  onOpenChange,
}: {
  /** The closed request. */
  postId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [notify, setNotify] = React.useState(false)
  const { unmerge, pending } = useUnmerge()
  const { data: preview, error } = useQuery({
    queryKey: previewKey(postId),
    queryFn: () => fetchUnmergePreview(postId),
    enabled: open,
    staleTime: 30_000,
    retry: false,
  })

  React.useEffect(() => {
    if (!error || !open) return
    toast.error(error.message)
    onOpenChange(false)
  }, [error, open, onOpenChange])

  React.useEffect(() => {
    if (open) setNotify(false)
  }, [open])

  const canUnmerge = !!preview && preview.kind !== "none" && !pending
  const canEmail = !!preview && !preview.opens.isPrivate && preview.recipients > 0

  async function confirm() {
    if (!canUnmerge) return
    const done = await unmerge(postId, { notifyVoters: canEmail && notify })
    if (done) onOpenChange(false)
  }

  // Return confirms, unless a control that takes it itself has focus.
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || e.isComposing) return
      const el = document.activeElement
      if (el instanceof HTMLButtonElement || el?.getAttribute("role") === "switch") return
      e.preventDefault()
      void confirm()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  })

  const note = !preview
    ? "Checking what goes back…"
    : preview.kind === "none"
      ? "This merge was made before it could be undone"
      : preview.kind === "partial"
        ? "An older merge: its comments and tags stay here"
        : "Nothing was deleted, so it all goes back"

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
      width="search"
      shouldFilter={false}
      contentClassName="p-0"
      icon={<MergeIcon className="size-3.5 opacity-80" />}
      title="Check unmerge"
      footer={
        <div className={footerClass}>
          <span className="min-w-0 truncate">{note}</span>
          <span className="flex shrink-0 items-center gap-1">
            <Button type="button" variant="plain" size="sm" className="bg-transparent dark:bg-transparent" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => void confirm()} disabled={!canUnmerge} className="gap-2">
              {pending ? "Unmerging…" : "Unmerge"}
              <span aria-hidden className="opacity-60">↵</span>
            </Button>
          </span>
        </div>
      }
    >
      {preview ? <UnmergeCheck preview={preview} notify={notify} canEmail={canEmail} onNotifyChange={setNotify} /> : <div className="h-[286px]" />}
    </CommandDialog>
  )
}

function UnmergeCheck({
  preview,
  notify,
  canEmail,
  onNotifyChange,
}: {
  preview: UnmergePreview
  notify: boolean
  canEmail: boolean
  onNotifyChange: (next: boolean) => void
}) {
  const { stays, opens } = preview
  const full = preview.kind === "full"
  const votesOff = Math.max(0, stays.upvotes - stays.upvotesAfter)

  return (
    <div className="flex flex-col">
      <div className="px-2.5 py-1.5">
        <div className={rowClass}>
          <StatusIcon status={stays.roadmapStatus || "pending"} className="size-4 shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{stays.title}</span>
          <span className={cn(chipClass, notionChip.gray.chip)}>Stays</span>
          <Votes>
            {stays.upvotes} → <span className="text-foreground">{stays.upvotesAfter}</span>
          </Votes>
        </div>
        <div className="flex h-6 items-center gap-3 px-2.5 text-xs text-muted-foreground">
          <span aria-hidden className="flex size-4 shrink-0 justify-center">↓</span>
          <span className="flex-1">gives back</span>
        </div>
        <div className={cn(rowClass, "bg-muted")}>
          <StatusIcon status={opens.roadmapStatus || "pending"} className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate font-medium text-foreground">{opens.title}</span>
          <span className={cn(chipClass, notionChip.blue.chip)}>Opens again</span>
          <Votes>
            <span className="text-foreground">{opens.upvotes}</span>
          </Votes>
        </div>
      </div>

      <div className="border-t border-border/60 px-2.5 py-1.5">
        <Property icon={VotesPropIcon} label="Voters">
          {full ? (
            <>
              <span className="shrink-0">{preview.votesBack} go back</span>
              {preview.overlap > 0 ? <Muted>· {preview.overlap} voted on both, keep a vote on each</Muted> : null}
            </>
          ) : (
            <span className="truncate">{votesOff} come off this count</span>
          )}
        </Property>
        <Property icon={CommentPropIcon} label="Comments">
          {full ? (
            <>
              {preview.commentsBack > 0 ? <span className="shrink-0">{preview.commentsBack} go back</span> : <Muted>None to move</Muted>}
              {preview.commentsSince > 0 ? <Muted>· {preview.commentsSince} written since stay here</Muted> : null}
            </>
          ) : (
            <Muted>Stay here</Muted>
          )}
        </Property>
        <Property icon={TagsPropIcon} label="Tags">
          {preview.tagsRemoved.length > 0 ? (
            <>
              {preview.tagsRemoved.map((t) => (
                <span key={t.id} className={cn(chipClass, "max-w-32 truncate", notionChip.red.chip)}>− {t.name}</span>
              ))}
              <Muted>came with the merge</Muted>
            </>
          ) : (
            <Muted>None to take off</Muted>
          )}
        </Property>
        <Property icon={LinkPropIcon} label="Old link">
          <span className="truncate">Opens its own page again</span>
        </Property>
        <Property icon={MailIcon} label="Tell voters">
          {opens.isPrivate ? (
            <Muted>Team only, nobody outside to email</Muted>
          ) : preview.recipients === 0 ? (
            <Muted>Nobody to email</Muted>
          ) : (
            <span className="truncate">
              Email the {preview.recipients} {preview.recipients === 1 ? "person" : "people"} that it's back
            </span>
          )}
          <Switch
            size="sm"
            className="ml-auto"
            checked={canEmail && notify}
            disabled={!canEmail}
            onCheckedChange={(next: boolean) => onNotifyChange(next)}
            aria-label="Email the people whose votes go back"
          />
        </Property>
      </div>
    </div>
  )
}

/**
 * A trigger that opens the check for one closed request. `children` gets the handlers: open on
 * click, start loading on hover.
 */
export function UnmergeTrigger({
  postId,
  children,
}: {
  postId: string
  children: (props: { onOpen: () => void; onPrefetch: () => void }) => React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  const prefetch = usePrefetchUnmerge()
  return (
    <>
      {children({ onOpen: () => setOpen(true), onPrefetch: () => prefetch(postId) })}
      <UnmergeDialog postId={postId} open={open} onOpenChange={setOpen} />
    </>
  )
}
