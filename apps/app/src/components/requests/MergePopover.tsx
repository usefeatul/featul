"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@featul/ui/components/button"
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@featul/ui/components/command"
import { MergeIcon, SearchIcon } from "@/components/global/icons"
import { toolbarItemClass } from "@featul/ui/components/toolbar"
import { ActionTooltip } from "@/components/global/ActionTooltip"
import { client } from "@featul/api/client"
import { useQuery } from "@tanstack/react-query"
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog"
import { toast } from "sonner"
import { readApiErrorMessage } from "@/hooks/postApiError"

type MergeCandidate = {
  id: string
  title: string
  slug: string
}

type MergeCandidatesResponse = {
  candidates?: MergeCandidate[]
}

export interface MergePopoverProps {
  postId: string
  workspaceSlug: string
  className?: string
}

export function MergePopover({ postId, workspaceSlug, className }: MergePopoverProps) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [mode, setMode] = React.useState<"merge_into" | "merge_here" | null>(null)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const { data: candidates = [], isLoading } = useQuery({
    queryKey: ["merge-candidates", postId, query],
    enabled: searchOpen,
    queryFn: async () => {
      const res = await client.post.searchMergeCandidates.$get({
        postId,
        query: query.trim(),
        excludeSelf: true,
      })
      const data = (await res
        .json()
        .catch(() => null)) as MergeCandidatesResponse | null
      return Array.isArray(data?.candidates) ? data.candidates : []
    },
    staleTime: 10_000,
  })

  function start(modeSel: "merge_into" | "merge_here") {
    setMode(modeSel)
    setOpen(false)
    setSearchOpen(true)
  }

  async function onSelectCandidate(targetId: string, slug: string) {
    if (!mode) return
    const res =
      mode === "merge_into"
        ? await client.post.merge.$post({ postId, targetPostId: targetId, mergeType: "merge_into" })
        : await client.post.mergeHere.$post({ postId, sourcePostIds: [targetId] })
    if (!res.ok) {
      toast.error(await readApiErrorMessage(res, "Couldn't merge these posts"))
      return
    }
    if (mode === "merge_into") {
      captureAnalyticsEvent(analyticsEvents.postsMerged, {
        post_id: postId,
        target_post_id: targetId,
        merge_type: "merge_into",
      })
      setSearchOpen(false)
      router.push(`/workspaces/${workspaceSlug}/requests/${slug}`)
    } else {
      captureAnalyticsEvent(analyticsEvents.postsMerged, {
        post_id: postId,
        target_post_id: targetId,
        merge_type: "merge_here",
      })
      setSearchOpen(false)
      router.refresh()
    }
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="Merge">
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="plain"
              size="icon-sm"
              className={className || toolbarItemClass}
              aria-label="Merge"
            >
              <MergeIcon className="size-[18px]" />
            </Button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent align="end" list className="w-fit min-w-0">
          <PopoverList>
            <PopoverListItem onClick={() => start("merge_into")}>
              <span className="text-sm">Merge with other</span>
            </PopoverListItem>
            <PopoverListItem onClick={() => start("merge_here")}>
              <span className="text-sm">Merge other here</span>
            </PopoverListItem>
          </PopoverList>
        </PopoverContent>
      </Popover>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen} title="Merge" width="wide" icon={<SearchIcon className="size-3.5 opacity-80" />}>
        <CommandInput
          value={query}
          onValueChange={(v) => setQuery(v)}
          placeholder="Search posts"
          aria-label="Search posts"
          // The window's title carries the search icon, as in the main search window.
          showIcon={false}
          wrapperClassName="px-4"
          className="px-0"
          onKeyDown={(e) => {
            if (e.key === "Enter" && candidates[0]) onSelectCandidate(candidates[0].id, candidates[0].slug)
          }}
        />
        <CommandList>
          <CommandEmpty />
          {isLoading ? null : candidates.length > 0 ? (
            <CommandGroup>
              {candidates.map((r) => (
                <CommandItem key={r.id} onSelect={() => onSelectCandidate(r.id, r.slug)}>
                  {r.title}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  )
}
