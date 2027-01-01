"use client"

import { BarTip } from "@/components/requests/page/RequestBar";
import React from "react"
import Link from "next/link"
import { Drawer } from "vaul"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"
import { cn } from "@featul/ui/lib/utils"
import BoardDot from "@/components/global/BoardDot"
import { ImageIcon, LoaderIcon, RetryIcon, SearchIcon, XMarkIcon } from "@/components/global/icons"
import { notion } from "@/components/requests/page/notion"
import { PostContent, type PostContentProps } from "../post/PostContent"
import type { BoardSummary, SimilarPost } from "@/types/post"
import type { ImageUploadResult } from "@/hooks/useSignedUpload"

/** True on a phone, where the composer takes the whole screen. */
export function usePhone() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(max-width: 47.99rem)")
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => window.matchMedia("(max-width: 47.99rem)").matches,
    () => false,
  )
}

/** The height left above the on-screen keyboard, so the bottom bar sits on top of it. */
export function useVisibleHeight(active: boolean) {
  const [height, setHeight] = React.useState<number | null>(null)
  React.useEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return
    const update = () => setHeight(viewport.height)
    update()
    viewport.addEventListener("resize", update)
    return () => viewport.removeEventListener("resize", update)
  }, [active])
  return height
}

type Props = Omit<PostContentProps, "className" | "autoFocusTitle"> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: { name?: string | null; image?: string | null } | null
  boards: BoardSummary[]
  selectedBoard: BoardSummary | null
  onSelectBoard: (board: BoardSummary) => void
  similar: SimilarPost[]
  fileInputRef: React.RefObject<HTMLInputElement | null>
  uploadImage: (file: File, options?: { quiet?: boolean }) => Promise<ImageUploadResult>
  ALLOWED_IMAGE_TYPES: string[]
  maxImages: number
  isPending: boolean
  canSubmit: boolean
  onSubmit: (e: React.FormEvent) => void
  formProps?: React.FormHTMLAttributes<HTMLFormElement>
}

/**
 * Sharing an idea on a phone (Paper "Create B"): the whole screen, Cancel and Post at the top,
 * who's posting and to which board, the title and details, ideas that look the same, and the
 * image button kept just above the keyboard.
 */
export function CreatePostPage({
  open,
  onOpenChange,
  user,
  boards,
  selectedBoard,
  onSelectBoard,
  similar,
  fileInputRef,
  uploadImage,
  ALLOWED_IMAGE_TYPES,
  maxImages,
  isPending,
  canSubmit,
  onSubmit,
  formProps,
  ...content
}: Props) {
  const [boardsOpen, setBoardsOpen] = React.useState(false)
  const height = useVisibleHeight(open)
  const name = user?.name || "Guest"

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} handleOnly repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content
          aria-describedby={undefined}
          style={height ? { height } : undefined}
          className={cn("fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-background outline-none", notion.font)}
        >
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col" {...formProps}>
            <div className="grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center px-4 pt-[env(safe-area-inset-top)]">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={cn("-ml-2 h-9 w-fit cursor-pointer rounded-lg px-2 text-base leading-5 focus-visible:outline-2 focus-visible:outline-ring", notion.label)}
              >
                Cancel
              </button>
              <Drawer.Title className={cn("m-0 text-base font-semibold leading-5", notion.text)}>New idea</Drawer.Title>
              <button
                type="submit"
                disabled={!canSubmit}
                className="flex h-[34px] cursor-pointer items-center gap-1.5 justify-self-end rounded-[9px] bg-primary px-3.5 text-[15px] font-semibold leading-5 text-primary-foreground transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40"
              >
                {isPending ? <LoaderIcon className="size-4 animate-spin" /> : null}
                Post
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
              <div className="flex min-w-0 items-center gap-2 px-4 pt-2 pb-3">
                <Avatar className="size-6 shrink-0">
                  {user?.image ? <AvatarImage src={user.image} alt="" /> : null}
                  <AvatarFallback className="text-[11px]">{name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className={cn("min-w-0 truncate text-[13px] leading-4", notion.label)}>{name} in</span>
                <button
                  type="button"
                  onClick={() => boards.length > 1 && setBoardsOpen(true)}
                  aria-haspopup={boards.length > 1 ? "dialog" : undefined}
                  className={cn(
                    "flex h-7 min-w-0 shrink-0 items-center gap-1.5 rounded-lg bg-[#F1F1EF] px-2.5 text-[13px] font-medium leading-4 dark:bg-white/[0.06]",
                    boards.length > 1 ? "cursor-pointer" : "cursor-default",
                    notion.text,
                  )}
                >
                  <BoardDot boardSlug={selectedBoard?.slug} />
                  <span className="truncate">{selectedBoard?.name ?? "Choose a board"}</span>
                  {boards.length > 1 ? (
                    <svg aria-hidden viewBox="0 0 12 12" className={cn("size-2.5 shrink-0", notion.icon)}>
                      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </button>
              </div>

              <PostContent
                {...content}
                hideImages
                autoFocusTitle
                className="flex-none px-4"
                titlePlaceholder="Give your idea a short title"
                titleClassName={cn("py-1 text-[22px] font-bold leading-[30px] tracking-[-0.01em] placeholder:text-[#C7C6C3] dark:placeholder:text-[#5A5A5A]", notion.text)}
                contentClassName={cn("py-1 text-[15px] leading-[22px] placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]", notion.text)}
                contentPlaceholder="Add details: what you need and how it would help you."
              />

              {similar.length > 0 ? (
                <div className="flex flex-col gap-1 px-2 pt-4 pb-3">
                  <div className="flex items-center gap-1.5 px-2 pb-0.5">
                    <SearchIcon aria-hidden className="size-3.5 text-[#CB912F]" />
                    <span className={cn("text-xs font-medium leading-4", notion.label)}>Already asked? Vote on it instead</span>
                  </div>
                  {similar.map((post) => (
                    <Link
                      key={post.id}
                      href={`/board/p/${post.slug}`}
                      onClick={() => onOpenChange(false)}
                      className="flex items-center gap-2.5 rounded-[10px] bg-[#F9F9F8] px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/[0.035]"
                    >
                      <span className={cn("min-w-0 flex-1 text-sm leading-[18px]", notion.text)}>{post.title}</span>
                      <span className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-background px-2.5 text-[13px] font-semibold leading-4 shadow-[inset_0_0_0_1px_#E9E9E7] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
                        <svg aria-hidden viewBox="0 0 12 12" className="size-2.5">
                          <path d="M6 2.2 10 7.4H2z" fill="currentColor" />
                        </svg>
                        <span className={cn("tabular-nums", notion.text)}>{post.upvotes ?? 0}</span>
                        <span className="sr-only"> upvotes</span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <ImageTray
              open={open}
              images={content.uploadedImages}
              uploading={content.uploadingImage}
              onRemove={content.handleRemoveImage}
              uploadImage={uploadImage}
              fileInputRef={fileInputRef}
              accept={ALLOWED_IMAGE_TYPES}
              max={maxImages}
            />
          </form>

          <Drawer.NestedRoot open={boardsOpen} onOpenChange={setBoardsOpen}>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
              <Drawer.Content
                aria-describedby={undefined}
                className={cn(
                  "fixed inset-x-0 bottom-0 z-50 flex max-h-[70dvh] flex-col rounded-t-[18px] bg-[#F7F7F5] pb-[max(16px,env(safe-area-inset-bottom))] outline-none dark:bg-[#202020]",
                  notion.font,
                )}
              >
                <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-[#DCDBD8] dark:bg-white/15" />
                <Drawer.Title className={cn("m-0 px-4 pt-3 pb-3.5 text-center text-base font-semibold leading-5", notion.text)}>
                  Post to
                </Drawer.Title>
                <div role="radiogroup" aria-label="Board" className="mx-4 mb-2 flex min-h-0 flex-col overflow-y-auto rounded-xl bg-white dark:bg-[#2A2A2A]">
                  {boards.map((board, i) => {
                    const on = board.id === selectedBoard?.id
                    return (
                      <button
                        key={board.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => {
                          onSelectBoard(board)
                          setBoardsOpen(false)
                        }}
                        className={cn(
                          "flex h-[50px] w-full shrink-0 cursor-pointer items-center gap-3 px-4 text-left text-[15px] leading-5",
                          i > 0 && "shadow-[inset_0_1px_0_#F1F1EF] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
                        )}
                      >
                        <BoardDot boardSlug={board.slug} />
                        <span className={cn("min-w-0 flex-1 truncate", notion.text, on && "font-medium")}>{board.name}</span>
                        {on ? (
                          <svg aria-hidden viewBox="0 0 14 14" className="size-4 shrink-0">
                            <path d="M3 7.3l2.6 2.6L11 4.4" fill="none" stroke="#2383E2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.NestedRoot>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/** A file the browser can't draw (HEIC, a broken file) leaves the tile plain instead of a broken image. */
const hideBroken = (event: React.SyntheticEvent<HTMLImageElement>) => {
  event.currentTarget.hidden = true
}

type Tile = {
  id: number
  file: File
  preview: string
  failed?: Extract<ImageUploadResult, { ok: false }>
}

/** The line under the tray: what went wrong with the first image that didn't make it. */
function trayError(tiles: Tile[], notice: string | null) {
  const failed = tiles.filter((tile) => tile.failed)
  const first = failed[0]?.failed
  if (!first) return notice
  if (first.kind === "too-large") {
    const big = failed.filter((tile) => tile.failed?.kind === "too-large").length
    return big > 1
      ? `${big} images are over 5 MB. Tap one to try a smaller one.`
      : "One image is over 5 MB. Tap it to try a smaller one."
  }
  if (first.kind === "type") return "That file type isn't supported. Tap it to pick a PNG, JPEG, WebP or GIF."
  return failed.length > 1 ? `${failed.length} images didn't upload. Tap one to try again.` : "One image didn't upload. Tap it to try again."
}

/**
 * Images on a phone (Paper "Upload 3"): a tray kept above the keyboard. The first tile adds
 * images, each image shows as a thumbnail with a remove badge, one on its way is dimmed with a
 * spinner, and one that failed keeps a red ring and a retry icon with a line saying why.
 */
function ImageTray({
  open,
  images,
  uploading,
  onRemove,
  uploadImage,
  fileInputRef,
  accept,
  max,
}: {
  open: boolean
  images: PostContentProps["uploadedImages"]
  uploading: boolean
  onRemove: (index: number) => void
  uploadImage: Props["uploadImage"]
  fileInputRef: React.RefObject<HTMLInputElement | null>
  accept: string[]
  max: number
}) {
  const [tiles, setTiles] = React.useState<Tile[]>([])
  const [notice, setNotice] = React.useState<string | null>(null)
  const nextId = React.useRef(0)
  const tilesRef = React.useRef(tiles)
  tilesRef.current = tiles
  const used = images.length + tiles.length
  const full = used >= max

  const drop = React.useCallback((id: number) => {
    setTiles((current) => {
      const tile = current.find((item) => item.id === id)
      if (tile) URL.revokeObjectURL(tile.preview)
      return current.filter((item) => item.id !== id)
    })
  }, [])

  // A failed image doesn't outlive the composer.
  React.useEffect(() => {
    if (open) return
    for (const tile of tilesRef.current) if (tile.failed) URL.revokeObjectURL(tile.preview)
    setTiles((current) => current.filter((tile) => !tile.failed))
    setNotice(null)
  }, [open])

  React.useEffect(() => () => tilesRef.current.forEach((tile) => URL.revokeObjectURL(tile.preview)), [])

  const send = async (batch: Tile[]) => {
    for (const tile of batch) {
      const result = await uploadImage(tile.file, { quiet: true })
      if (result.ok) drop(tile.id)
      else setTiles((current) => current.map((item) => (item.id === tile.id ? { ...item, failed: result } : item)))
    }
  }

  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ""
    if (files.length === 0) return
    const room = Math.max(0, max - used)
    setNotice(files.length > room ? `You can add up to ${max} images.` : null)
    const batch = files.slice(0, room).map((file) => ({ id: nextId.current++, file, preview: URL.createObjectURL(file) }))
    if (batch.length === 0) return
    setTiles((current) => [...current, ...batch])
    void send(batch)
  }

  const retry = (tile: Tile) => {
    if (tile.failed?.kind === "failed") {
      setTiles((current) => current.map((item) => (item.id === tile.id ? { ...item, failed: undefined } : item)))
      void send([tile])
      return
    }
    // The same file would fail again, so let them choose another in its place.
    drop(tile.id)
    fileInputRef.current?.click()
  }

  const error = trayError(tiles, notice)
  const badge =
    "absolute -top-1.5 -right-1.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-[#37352F] text-white ring-2 ring-background focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#E6E6E5] dark:text-[#191919]"

  return (
    <div className="shrink-0 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_#E9E9E7] dark:shadow-[0_-1px_0_rgba(255,255,255,0.08)]">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept.join(",")}
        onChange={pick}
        className="hidden"
        disabled={full}
        multiple={max > 1}
      />
      {used === 0 ? (
        <div className="flex h-11 items-center px-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={cn("-ml-1.5 flex h-9 cursor-pointer items-center gap-2 rounded-lg px-1.5 text-[13px] leading-4 focus-visible:outline-2 focus-visible:outline-ring", notion.faint)}
          >
            <ImageIcon aria-hidden className="size-5 text-[#529CCA]" />
            Add images
          </button>
          {notice ? <span className="ml-auto text-xs leading-4 text-[#C4554D]">{notice}</span> : null}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 pt-2 pb-2">
          <div className="flex items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto px-4 pt-1.5 pb-0.5 scrollbar-hide">
              {!full ? (
                <BarTip label="Add images">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Add images"
                    className="flex size-[52px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#D3D1CB] bg-[#F9F9F8] focus-visible:outline-2 focus-visible:outline-ring dark:border-white/15 dark:bg-white/[0.04]"
                  >
                    <ImageIcon aria-hidden className="size-5 text-[#529CCA]" />
                  </button>
                </BarTip>
              ) : null}
              {images.map((image, index) => (
                <div key={`${image.url}-${index}`} className="relative size-[52px] shrink-0">
                  {/* A thumbnail of the image they just picked: a plain img keeps the signed URL as is. */}
                  <img src={image.previewUrl || image.url} alt={image.name} className="size-full rounded-xl bg-[#F1F1EF] object-cover dark:bg-white/[0.06]" />
                  <BarTip label="Remove image">
                    <button type="button" onClick={() => onRemove(index)} disabled={uploading} aria-label={`Remove ${image.name}`} className={cn(badge, "disabled:opacity-50")}>
                      <XMarkIcon aria-hidden className="size-3" strokeWidth={3} />
                    </button>
                  </BarTip>
                </div>
              ))}
              {tiles.map((tile) =>
                tile.failed ? (
                  <div key={tile.id} className="relative size-[52px] shrink-0">
                    <BarTip label={tile.failed.kind === "failed" ? "Try again" : "Choose another image"}>
                      <button
                        type="button"
                        onClick={() => retry(tile)}
                        aria-label={tile.failed.kind === "failed" ? `Try ${tile.file.name} again` : `Choose another image for ${tile.file.name}`}
                        className="relative size-full cursor-pointer overflow-hidden rounded-xl bg-[#FBE4E4] shadow-[inset_0_0_0_1.5px_#E9A6A1] focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#C4554D]/15"
                      >
                        <img src={tile.preview} alt="" onError={hideBroken} className="absolute inset-0 size-full object-cover opacity-25" />
                        <RetryIcon aria-hidden className="relative mx-auto size-5 text-[#C4554D]" strokeWidth={2.4} />
                      </button>
                    </BarTip>
                    <BarTip label="Remove image">
                      <button type="button" onClick={() => drop(tile.id)} aria-label={`Remove ${tile.file.name}`} className={badge}>
                        <XMarkIcon aria-hidden className="size-3" strokeWidth={3} />
                      </button>
                    </BarTip>
                  </div>
                ) : (
                  <div key={tile.id} className="relative flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F1F1EF] dark:bg-white/[0.06]">
                    <img src={tile.preview} alt="" onError={hideBroken} className="absolute inset-0 size-full object-cover opacity-45" />
                    <LoaderIcon aria-label={`Uploading ${tile.file.name}`} className="relative size-5 animate-spin text-[#37352F] dark:text-white" />
                  </div>
                ),
              )}
            </div>
            <span className={cn("shrink-0 pr-4 pl-2 text-[13px] tabular-nums leading-4", notion.faint)}>
              {used}/{max}
            </span>
          </div>
          {error ? (
            <p role="alert" className="m-0 px-4 text-[13px] leading-[18px] text-[#C4554D]">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
