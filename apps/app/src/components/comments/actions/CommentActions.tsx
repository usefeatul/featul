"use client"

import React from "react"
import { MoreHorizontal, MoreVertical } from "@/components/global/icons"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverList,
} from "@featul/ui/components/popover"
import { Button } from "@featul/ui/components/button"
import { Toolbar, toolbarItemClass } from "@featul/ui/components/toolbar"
import { cn } from "@featul/ui/lib/utils"
import { ActionTooltip } from "@/components/global/ActionTooltip"
import CommentDeleteAction from "./CommentDeleteAction"
import CommentReportAction from "./CommentReportAction"
import CommentEditAction from "./CommentEditAction"
import CommentPinAction from "./CommentPinAction"
import CommentVisibilityAction from "./CommentVisibilityAction"
import CommentReportDialog from "./CommentReportDialog"
import type { CommentSurface } from "@/lib/comment/shared"

interface CommentActionsProps {
  commentId: string
  postId: string
  surface?: CommentSurface
  isAuthor: boolean
  canDelete?: boolean
  canPin?: boolean
  isPinned?: boolean
  isInternal?: boolean
  canToggleVisibility?: boolean
  onEdit?: () => void
  onDeleteSuccess?: () => void
  /** Just the menu button, without the toolbar frame around it; "toolbar" sizes it for the comment hover bar. */
  bare?: boolean | "toolbar"
}

export default function CommentActions({
  commentId,
  postId,
  surface = "workspace",
  isAuthor,
  canDelete = false,
  canPin = false,
  isPinned = false,
  isInternal = false,
  canToggleVisibility = false,
  onEdit,
  onDeleteSuccess,
  bare = false,
}: CommentActionsProps) {
  const [open, setOpen] = React.useState(false)
  const [showReportDialog, setShowReportDialog] = React.useState(false)

  const menu = (
        <Popover open={open} onOpenChange={setOpen}>
          <ActionTooltip label="More options">
            <PopoverTrigger asChild>
              {bare ? (
                bare === "toolbar" ? (
                  <button
                    type="button"
                    className="flex size-[26px] cursor-pointer items-center justify-center rounded-[6px] text-[#787774] transition-colors hover:bg-[#37352F]/[0.06] hover:text-[#37352F] focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#37352F]/[0.06] dark:text-[#9B9B9B] dark:hover:bg-white/[0.07] dark:hover:text-[#D4D4D4] dark:data-[state=open]:bg-white/[0.07]"
                    aria-label="More options"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label="More options"
                  >
                    <MoreVertical className="size-3.5" />
                  </button>
                )
              ) : (
                <Button
                  type="button"
                  variant="plain"
                  size="xs"
                  className={cn(toolbarItemClass, "h-8 w-8 px-0")}
                  aria-label="More options"
                >
                  <MoreVertical className="size-3.5" />
                </Button>
              )}
            </PopoverTrigger>
          </ActionTooltip>
        <PopoverContent align="end" list>
          <PopoverList>
            {canPin && (
              <CommentPinAction
                commentId={commentId}
                isPinned={isPinned}
                onSuccess={onDeleteSuccess}
                onCloseMenu={() => setOpen(false)}
              />
            )}
            {isAuthor ? (
              <>
                {onEdit && (
                  <CommentEditAction onEdit={onEdit} onCloseMenu={() => setOpen(false)} />
                )}
                {canToggleVisibility && (
                  <CommentVisibilityAction
                    commentId={commentId}
                    isInternal={isInternal}
                    onSuccess={onDeleteSuccess}
                    onCloseMenu={() => setOpen(false)}
                  />
                )}
                {canDelete && (
                  <CommentDeleteAction 
                    commentId={commentId}
                    postId={postId}
                    surface={surface}
                    onSuccess={onDeleteSuccess}
                    onCloseMenu={() => setOpen(false)} 
                  />
                )}
              </>
            ) : (
              <>
                {canToggleVisibility && (
                  <CommentVisibilityAction
                    commentId={commentId}
                    isInternal={isInternal}
                    onSuccess={onDeleteSuccess}
                    onCloseMenu={() => setOpen(false)}
                  />
                )}
                {canDelete && (
                  <CommentDeleteAction 
                    commentId={commentId}
                    postId={postId}
                    surface={surface}
                    onSuccess={onDeleteSuccess} 
                    onCloseMenu={() => setOpen(false)} 
                  />
                )}
                <CommentReportAction 
                  onClick={() => {
                    setOpen(false)
                    setShowReportDialog(true)
                  }}
                />
              </>
            )}
          </PopoverList>
        </PopoverContent>
      </Popover>
  )

  return (
    <>
      {bare ? menu : (
        <Toolbar variant="soft" size="sm" className="w-fit">
          {menu}
        </Toolbar>
      )}

      <CommentReportDialog 
        open={showReportDialog} 
        onOpenChange={setShowReportDialog} 
        commentId={commentId} 
      />
    </>
  )
}
