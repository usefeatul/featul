import React from "react"
import { useTimeLabel } from "@/components/providers/PrefsProvider"
import PinnedBadge from "./PinnedBadge"
import CommentCollapseToggle from "./CommentCollapseToggle"
import { commentBadgeClass } from "./styles"
import { Tooltip, TooltipTrigger, TooltipContent } from "@featul/ui/components/tooltip"
import {
  EditIcon,
  LockIcon,
} from "@/components/global/icons";

import { ReportIndicator } from "../requests/ReportIndicator"
import type { CommentData } from "../../types/comment"

interface CommentHeaderProps {
  comment: CommentData
  isOwner: boolean
  hasReplies: boolean
  isCollapsed: boolean
  onToggleCollapse?: () => void
  hidePublicMemberIdentity?: boolean
  /** Set on the activity timeline: avatar first, then what they did, menu at the end. */
  timeline?: { verb: string; avatar: React.ReactNode; actions: React.ReactNode }
}

export default function CommentHeader({
  comment,
  isOwner,
  hasReplies,
  isCollapsed,
  onToggleCollapse,
  hidePublicMemberIdentity,
  timeline,
}: CommentHeaderProps) {
  const timeLabel = useTimeLabel();
  const isGuest = !comment.authorName || comment.authorName === "Guest"
  const displayName = hidePublicMemberIdentity && !isGuest ? "Member" : comment.authorName
  const editedAt = comment.editedAt || comment.updatedAt || comment.createdAt
  const editedLabel = timeLabel(editedAt)

  const header = (
    <div
      className={
        timeline
          ? "flex min-h-7 min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 leading-5"
          : "flex min-w-0 flex-wrap items-center gap-2 leading-none"
      }
    >
      {timeline && <span className="mr-0.5 flex shrink-0">{timeline.avatar}</span>}
      <span className="text-sm font-semibold text-foreground">
        {displayName}
      </span>
      {timeline && (
        <span className="text-[13.5px] text-muted-foreground">{timeline.verb}</span>
      )}
      <span className={timeline ? "text-xs text-muted-foreground" : "text-xs text-muted-foreground/60"}>
        {timeline ? "· " : ""}
        {timeLabel(comment.createdAt)}
      </span>
      {comment.isEdited && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={commentBadgeClass}>
              <EditIcon width={10} height={10} className="text-accent" />
              Edited
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4} className="w-auto whitespace-nowrap px-2 py-1 text-xs">
            {editedLabel ? `Edited ${editedLabel}` : "Edited"}
          </TooltipContent>
        </Tooltip>
      )}
      {comment.isPinned && <PinnedBadge />}
      {comment.isInternal && !timeline && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={commentBadgeClass}>
              <LockIcon width={10} height={10} className="text-accent" />
              Internal
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4} className="w-auto whitespace-nowrap px-2 py-1 text-xs">
            Internal only
          </TooltipContent>
        </Tooltip>
      )}
      {hasReplies && onToggleCollapse && (
        <CommentCollapseToggle
          isCollapsed={isCollapsed}
          replyCount={comment.replyCount}
          onToggle={onToggleCollapse}
        />
      )}
      {isOwner && (
        <ReportIndicator count={comment.reportCount || 0} />
      )}
    </div>
  )

  if (!timeline) return header

  return (
    <div className="flex min-w-0 items-start gap-2">
      {header}
      {timeline.actions ? <span className="flex shrink-0">{timeline.actions}</span> : null}
    </div>
  )
}
