"use client"

import React from "react"
import { MoreVertical } from "@/components/global/icons"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverList,
} from "@featul/ui/components/popover"
import { Button } from "@featul/ui/components/button"
import { Toolbar, toolbarItemClass } from "@featul/ui/components/toolbar"
import { cn } from "@featul/ui/lib/utils"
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
  /** Just the menu button, without the toolbar frame around it. */
  bare?: boolean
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
          <PopoverTrigger asChild>
            {bare ? (
              <button
                type="button"
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                aria-label="More options"
              >
                <MoreVertical className="size-3.5" />
              </button>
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
