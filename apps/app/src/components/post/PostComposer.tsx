"use client"

import React from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"
import { Button } from "@featul/ui/components/button"
import { ArrowUp, ImageIcon, LoaderIcon } from "@/components/global/icons"
import { PostContent, type PostContentProps } from "./PostContent"
import { ActionTooltip } from "@/components/global/ActionTooltip"

/** Look for the board, status and tag selectors inside the composer. */
export const composerChipClass =
  "h-8 bg-black/5 text-foreground hover:bg-black/10 dark:bg-white/[0.06] dark:hover:bg-white/10"

type PostComposerProps = Omit<PostContentProps, "className" | "autoFocusTitle"> & {
  /** `note` sits beside the name. `wrap` turns the avatar, name and note into one control. */
  author: {
    name: string
    image?: string | null
    note: React.ReactNode
    wrap?: (identity: React.ReactNode) => React.ReactNode
  }
  fileInputRef: React.RefObject<HTMLInputElement | null>
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  ALLOWED_IMAGE_TYPES: string[]
  maxImages: number
  isPending: boolean
  canSubmit: boolean
  /** Between the text and the toolbar, such as similar posts. */
  similar?: React.ReactNode
  /** Extra controls after the image button, such as status and tags. */
  tools?: React.ReactNode
  /** Sits beside the send button. */
  voice?: React.ReactNode
  /** Takes over the toolbar while voice typing. */
  recording?: React.ReactNode
}

/** The body of the create post dialog: who is posting, what they say, and one toolbar. */
export function PostComposer({
  author,
  fileInputRef,
  handleFileSelect,
  ALLOWED_IMAGE_TYPES,
  maxImages,
  isPending,
  canSubmit,
  similar,
  tools,
  voice,
  recording,
  ...content
}: PostComposerProps) {
  const atLimit = content.uploadedImages.length >= maxImages
  const identity = (
    <>
      <Avatar className="size-6">
        {author.image ? <AvatarImage src={author.image} alt="" /> : null}
        <AvatarFallback className="text-[11px]">{author.name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="truncate text-sm font-semibold text-foreground">{author.name}</span>
      <span className="shrink-0 text-[13px] text-muted-foreground">{author.note}</span>
    </>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-8 min-w-0 items-center gap-2 pb-2">
        {author.wrap ? author.wrap(identity) : identity}
      </div>

      <PostContent {...content} autoFocusTitle className="px-0" />

      {similar ? <div className="-mx-4">{similar}</div> : null}

      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        disabled={content.uploadingImage || atLimit}
        multiple={maxImages > 1}
      />

      <div className="mt-3 flex min-h-9 items-center gap-1.5">
        {recording ?? (
          <>
            <ActionTooltip label="Add image" side="top">
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                className="size-8 border-0 bg-transparent p-0 text-accent shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:bg-transparent dark:hover:bg-white/5"
                onClick={() => fileInputRef.current?.click()}
                disabled={content.uploadingImage || atLimit}
                aria-label="Add image"
              >
                {content.uploadingImage ? <LoaderIcon className="size-4" /> : <ImageIcon className="size-4" />}
              </Button>
            </ActionTooltip>
            {content.uploadedImages.length > 0 ? (
              <span className="text-[11px] tabular-nums text-accent">
                {content.uploadedImages.length}/{maxImages}
              </span>
            ) : null}
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">{tools}</div>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {voice}
              <ActionTooltip label="Create post" side="top">
                <button
                  type="submit"
                  disabled={!canSubmit}
                  aria-label={isPending ? "Creating post" : "Create post"}
                  aria-keyshortcuts="Meta+Enter Control+Enter"
                  className="flex size-9 cursor-pointer items-center justify-center control-radius bg-primary text-primary-foreground transition-[filter,opacity] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100"
                >
                  {isPending ? <LoaderIcon className="size-4" /> : <ArrowUp className="size-4" strokeWidth={2.5} />}
                </button>
              </ActionTooltip>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
