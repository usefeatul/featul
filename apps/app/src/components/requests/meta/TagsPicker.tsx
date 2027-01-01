"use client"

import { TagDot } from "@/components/global/tag";
import React from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import { client } from "@featul/api/client"
import { toast } from "sonner"

type Tag = {
  id: string
  name: string
  slug: string
  color?: string | null
}

type TagsByWorkspaceResponse = {
  tags?: Array<{
    id?: string | number
    name?: string
    slug?: string
    color?: string | null
  }>
}

type TagsPickerProps = {
  workspaceSlug: string
  postId: string
  value?: Array<{ id: string; name: string }>
  /** What opens the list. */
  trigger: React.ReactElement
  onChange?: (next: Tag[]) => void
}

export default function TagsPicker({ workspaceSlug, postId, value = [], trigger, onChange }: TagsPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() => value.map((t) => t.id))
  const queryClient = useQueryClient()

  React.useEffect(() => {
    setSelectedIds(value.map((t) => t.id))
  }, [value])

  const { data: items = [], isLoading, refetch } = useQuery({
    queryKey: ["tags", workspaceSlug],
    queryFn: async () => {
      const res = await client.board.tagsByWorkspaceSlug.$get({ slug: workspaceSlug })
      const data = (await res.json().catch(() => null)) as TagsByWorkspaceResponse | null
      const tags = Array.isArray(data?.tags) ? data.tags : []
      return tags.map((tag): Tag => ({
        id: String(tag.id ?? ""),
        name: String(tag.name ?? ""),
        slug: String(tag.slug ?? ""),
        color: tag.color ?? null,
      }))
    },
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  // Tags can be added elsewhere (settings, a teammate), so opening the list checks again.
  React.useEffect(() => {
    if (open) void refetch()
  }, [open, refetch])

  const mutation = useMutation({
    mutationFn: async (nextIds: string[]) => {
      const res = await client.post.update.$post({
        postId,
        tags: nextIds,
      })
      if (!res.ok) {
        throw new Error("Failed to update tags")
      }
      return nextIds
    },
    onError: () => toast.error("Could not update tags. Please try again."),
    onSuccess: async (nextIds) => {
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] })
      setSelectedIds(nextIds)
      const available = new Map<string, Tag>([...value.map((tag) => [tag.id, { ...tag, slug: "" }] as const), ...items.map((tag) => [tag.id, tag] as const)])
      const nextTags = nextIds.flatMap((id) => { const tag = available.get(id); return tag ? [tag] : [] })
      onChange?.(nextTags)
      await queryClient.invalidateQueries({ queryKey: ["tags", workspaceSlug], exact: false })
    },
  })

  const toggleTag = (tagId: string) => {
    if (mutation.isPending) return
    const exists = selectedIds.includes(tagId)
    const next = exists ? selectedIds.filter((id) => id !== tagId) : [...selectedIds, tagId]
    mutation.mutate(next)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent list className="w-fit" align="end">
        {isLoading ? (
          <div className="p-3 text-sm text-accent">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-3 text-sm text-accent">No tags</div>
        ) : (
          <PopoverList>
            {items.map((it) => {
              const isSelected = selectedIds.includes(it.id)
              return (
                <PopoverListItem
                  key={it.id}
                  role="menuitemcheckbox"
                  aria-checked={isSelected}
                  disabled={mutation.isPending}
                  onClick={() => toggleTag(it.id)}
                >
                  <TagDot />
                  <span className="text-sm truncate">{it.name}</span>
                  {isSelected ? <span className="ml-auto text-xs">✓</span> : null}
                </PopoverListItem>
              )
            })}
          </PopoverList>
        )}
      </PopoverContent>
    </Popover>
  )
}
