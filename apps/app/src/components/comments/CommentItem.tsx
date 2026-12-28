"use client"

import React, { useMemo, useState } from "react"
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@featul/ui/components/avatar"
import CommentForm from "./CommentForm"
import RoleBadge from "../global/RoleBadge"
import { useWorkspaceRole } from "@/hooks/useWorkspaceAccess"
import { getInitials, getPrivacySafeDisplayUser } from "@/utils/user"
import CommentHeader from "./CommentHeader"
import CommentContent from "./CommentContent"
import CommentEditor from "./CommentEditor"
import Reactions from "./reactions"
import CommentReplyButton from "./actions/CommentReplyAction"
import CommentActions from "./actions/CommentActions"
import { useCommentEdit } from "../../hooks/useCommentEdit"
import { useMentionableMembers } from "../../hooks/useMentions"
import type { CommentData } from "../../types/comment"
import type { CommentSurface } from "@/lib/comment/shared"
import { settingsSurfaceHeaderClass } from "@/components/settings/global/SectionCard"
import { cn } from "@featul/ui/lib/utils"
import { commentCardInnerClass, commentCardShellClass } from "./styles"

interface CommentItemProps {
  comment: CommentData
  currentUserId?: string | null
  onReplySuccess?: () => void
  onUpdate?: () => void
  depth?: number
  hasReplies?: boolean
  isCollapsed?: boolean
  onToggleCollapse?: () => void
  workspaceSlug?: string
  surface?: CommentSurface
  hidePublicMemberIdentity?: boolean
  /** `timeline` puts the author on a line above a card, for the activity timeline. */
  variant?: "thread" | "timeline"
  /** Names of the person reading, to say when a comment mentions them. */
  viewerName?: string
}

export default function CommentItem({
  comment,
  currentUserId,
  onReplySuccess,
  onUpdate,
  depth = 0,
  hasReplies = false,
  isCollapsed = false,
  onToggleCollapse,
  workspaceSlug,
  surface = "workspace",
  hidePublicMemberIdentity,
  variant = "thread",
  viewerName,
}: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [isReplyBusy, setIsReplyBusy] = useState(false)

  const { isOwner, role } = useWorkspaceRole(workspaceSlug || "")
  const isAuthor = currentUserId ? comment.authorId === currentUserId : false
  const canDelete = isAuthor || (workspaceSlug ? isOwner : false)
  const canUseInternalComments = Boolean(workspaceSlug && (isOwner || role !== null))
  const canToggleVisibility = surface === "workspace" && canDelete && canUseInternalComments
  const canReply = depth < 3

  const {
    isEditing,
    setIsEditing,
    editContent,
    setEditContent,
    isPending,
    handleKeyDown,
    handleBlur,
  } = useCommentEdit({
    commentId: comment.id,
    initialContent: comment.content,
    onUpdate,
  })
  const { members: mentionableMembers } = useMentionableMembers(
    isEditing ? workspaceSlug : undefined,
  )
  const mentionNames = useMemo(() => {
    const names = new Set<string>()
    for (const member of mentionableMembers) {
      const name = (member.name || "").trim()
      if (name) names.add(name)
    }
    for (const name of comment.metadata?.mentions || []) {
      const trimmed = (name || "").trim()
      if (trimmed) names.add(trimmed)
    }
    return [...names]
  }, [mentionableMembers, comment.metadata?.mentions])

  const displayUser = getPrivacySafeDisplayUser(
    {
      name: comment.authorName || "Guest",
      image: comment.authorImage || "",
      email: ""
    },
    hidePublicMemberIdentity,
    comment.id
  )

  const isGuest = !comment.authorName || comment.authorName === "Guest"
  const showHiddenIdentity = hidePublicMemberIdentity && !isGuest
  const initials = getInitials(displayUser.name)
  const timeline = variant === "timeline"

  const body = isEditing ? (
    <CommentEditor
      value={editContent}
      onChange={setEditContent}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      isPending={isPending}
      mentionNames={mentionNames}
    />
  ) : (
    <CommentContent content={comment.content} metadata={comment.metadata} />
  )

  const reactions = (
    <Reactions commentId={comment.id} postId={comment.postId} surface={surface} reactions={comment.reactions} />
  )

  const actions = (
    <CommentActions
      commentId={comment.id}
      postId={comment.postId}
      isAuthor={isAuthor}
      canDelete={canDelete}
      canToggleVisibility={canToggleVisibility}
      canPin={isOwner}
      isPinned={!!comment.isPinned}
      isInternal={Boolean(comment.isInternal)}
      surface={surface}
      onEdit={() => setIsEditing(true)}
      onDeleteSuccess={onUpdate}
      bare={timeline}
    />
  )

  const replyFields = (
    <CommentForm
      postId={comment.postId}
      parentId={comment.id}
      workspaceSlug={workspaceSlug}
      surface={surface}
      defaultInternal={Boolean(comment.isInternal)}
      onSuccess={() => {
        setShowReplyForm(false)
        onReplySuccess?.()
      }}
      onBusyChange={setIsReplyBusy}
      compact
      placeholder={timeline ? `Reply to ${displayUser.name}…` : "Write a reply..."}
      autoFocus
      buttonText="Reply"
    />
  )

  const replyForm = !showReplyForm ? null : timeline ? (
    <div className="mt-2 rounded-[14px]! border border-border/60 bg-card px-3.5 pb-3 pt-1.5 shadow-xs has-[[data-dictation=recording]]:ring-1 has-[[data-dictation=recording]]:ring-primary/50">
      {replyFields}
    </div>
  ) : (
    <div className={cn(commentCardShellClass, "mt-3")}>
      <header className={settingsSurfaceHeaderClass}>
        <h2 className="min-w-0 truncate text-sm font-medium leading-6 text-foreground">
          Reply to {displayUser.name}
        </h2>
      </header>
      <div className={commentCardInnerClass}>{replyFields}</div>
    </div>
  )

  if (timeline) {
    const mentionsViewer = Boolean(
      viewerName &&
        !isAuthor &&
        comment.metadata?.mentions?.some(
          (name) => name.trim().toLowerCase() === viewerName.trim().toLowerCase(),
        ),
    )
    const verb = mentionsViewer
      ? "mentioned you in a comment"
      : comment.isInternal
        ? "added an internal note"
        : "commented"
    return (
      <div className="min-w-0">
        <CommentHeader
          comment={comment}
          isOwner={isOwner}
          hasReplies={false}
          isCollapsed={false}
          hidePublicMemberIdentity={showHiddenIdentity}
          timeline={{
            verb,
            avatar: (
              <Avatar className="relative size-5 shrink-0 overflow-visible">
                <AvatarImage src={displayUser.image} alt="" />
                <AvatarFallback className="bg-muted text-[9px] text-muted-foreground">
                  {initials}
                </AvatarFallback>
                {!showHiddenIdentity && (
                  <RoleBadge role={comment.role} isOwner={comment.isOwner} className="scale-75" />
                )}
              </Avatar>
            ),
            actions: isEditing ? null : actions,
          }}
        />
        <div
          className={cn(
            "mt-2 overflow-hidden rounded-[14px]! border border-border/60 bg-card px-3.5 py-2.5 shadow-xs",
            comment.isInternal && "border-l-[3px] border-l-amber-400 dark:border-l-amber-500/70",
          )}
        >
          {body}
          {!isEditing ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {reactions}
                {comment.isInternal && (
                  <span className="text-xs text-muted-foreground">Only your team can see this</span>
                )}
              </div>
              {canReply ? (
                <button
                  type="button"
                  onClick={() => setShowReplyForm((open) => !open)}
                  disabled={isReplyBusy}
                  aria-expanded={showReplyForm}
                  aria-label={showReplyForm ? "Cancel reply" : "Reply to comment"}
                  className="ml-auto h-7 cursor-pointer rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                >
                  {showReplyForm ? "Cancel" : "Reply"}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        {replyForm}
      </div>
    )
  }

  return (
    <div className="group min-w-0">
      <div className="flex min-w-0 items-start gap-2">
        <div
          className="flex min-w-0 flex-1 items-start gap-2.5"
        >
          <Avatar className="relative mt-0.5 size-7 shrink-0 overflow-visible">
            <AvatarImage src={displayUser.image} alt={displayUser.name} />
            <AvatarFallback className="bg-muted text-[10px] text-muted-foreground">
              {initials}
            </AvatarFallback>
            {!showHiddenIdentity && (
              <RoleBadge role={comment.role} isOwner={comment.isOwner} />
            )}
          </Avatar>
          <div className="min-w-0 flex-1">
            <CommentHeader
              comment={comment}
              isOwner={isOwner}
              hasReplies={hasReplies}
              isCollapsed={isCollapsed || false}
              onToggleCollapse={onToggleCollapse}
              hidePublicMemberIdentity={showHiddenIdentity}
            />

            <div className="mt-1">{body}</div>

            {!isEditing ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">{reactions}</div>
            ) : null}
          </div>
        </div>

        {!isEditing ? (
          <div className="flex shrink-0 flex-col items-end justify-between self-stretch">
            {actions}
            {canReply ? (
              <CommentReplyButton
                onClick={() => setShowReplyForm((open) => !open)}
                isActive={showReplyForm}
                disabled={isReplyBusy}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {replyForm}
    </div>
  )
}
