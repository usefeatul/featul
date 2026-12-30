"use client"

import React from "react"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"
import { getInitials } from "@/utils/user"
import { relativeTime } from "@/lib/time"
import { modalInnerClass, modalShellClass, overlayRoundedClass, overlayRoundedInnerClass } from "@featul/ui/lib/overlay"
import { cn } from "@featul/ui/lib/utils"
import { motion, type HTMLMotionProps } from "framer-motion"

export interface NotificationItem {
  id: string
  type?: "feedback" | "changelog"
  path?: string
  workspaceSlug?: string
  postSlug?: string
  entryId?: string
  entrySlug?: string
  postTitle?: string | null
  entryTitle?: string | null
  authorImage?: string | null
  authorName?: string | null
  isRead?: boolean
  isArchived?: boolean
  createdAt: string | Date
  /** Request mentions: the comment that names you, for replying and liking in place. */
  postId?: string
  postStatus?: string | null
  commentId?: string
  excerpt?: string | null
  format?: "markdown" | null
  mentionNames?: string[]
  likes?: number
  liked?: boolean
  canReply?: boolean
  entryStatus?: "draft" | "published"
}

export type NotificationLinkMode = "public" | "workspace"

/** Workspace vs public notification URL. `path` wins when present. */
export function resolveNotificationHref(
  notification: NotificationItem,
  linkMode: NotificationLinkMode = "public",
): string {
  if (linkMode === "workspace" && notification.workspaceSlug) {
    if (notification.type === "changelog" && notification.entryId) {
      return `/workspaces/${notification.workspaceSlug}/changelog/${notification.entryId}/edit`
    }
    if (notification.postSlug) {
      return `/workspaces/${notification.workspaceSlug}/requests/${notification.postSlug}`
    }
  }

  if (notification.path) return notification.path
  if (notification.type === "changelog") {
    return `/changelog/p/${notification.entrySlug}`
  }
  return `/board/p/${notification.postSlug}`
}

interface NotificationsPanelProps {
  notifications: NotificationItem[]
  markRead: (id: string) => void
  onMarkAllRead?: () => void
  linkMode?: NotificationLinkMode
}

const NotificationsPanel = React.forwardRef<
  HTMLDivElement,
  NotificationsPanelProps & HTMLMotionProps<"div">
>(({ notifications, markRead, onMarkAllRead, linkMode = "public", ...props }, ref) => {
  return (
    <motion.div
      ref={ref}
      {...props}
      className={cn(
        modalShellClass,
        overlayRoundedClass,
        "z-50 w-80 max-h-[36rem] max-w-[90vw] overflow-y-auto p-1 text-popover-foreground",
        linkMode === "workspace" && "flex h-80 max-h-[calc(100dvh-2rem)] flex-col overflow-hidden",
      )}
      role="dialog"
      aria-label="Notifications"
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.2 }}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 px-1 py-2">
        <span className="text-sm font-medium">Notifications</span>
        {onMarkAllRead ? (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={onMarkAllRead}
          >
            Mark all as read
          </button>
        ) : null}
      </header>
      <div className={cn(modalInnerClass, overlayRoundedInnerClass, "p-0", linkMode === "workspace" && "flex min-h-0 flex-1 flex-col overflow-y-auto")}>
        {notifications.length === 0 ? (
          <div className={cn("px-5 py-5 text-sm text-muted-foreground flex justify-center", linkMode === "workspace" && "flex-1 items-center")}>
            No notifications
          </div>
        ) : (
          <ul className="list-none">
            {notifications.map((n) => (
              <li key={n.id} className="px-1.5 py-1">
                <Link
                  href={resolveNotificationHref(n, linkMode)}
                  className="menu-row px-2 py-1.5 flex items-center gap-2 rounded-[0.625rem] [corner-shape:squircle] transition-colors hover:bg-foreground/[0.05] dark:hover:bg-foreground/[0.07]"
                  onClick={() => markRead(n.id)}
                >
                  <div className="relative">
                    <Avatar className="size-7">
                      <AvatarImage src={n.authorImage ?? ""} />
                      <AvatarFallback className="text-sm font-medium">
                        {getInitials(n.authorName || "U")}
                      </AvatarFallback>
                    </Avatar>
                    {!n.isRead && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-lg bg-orange-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="text-xs">
                      <span className="font-bold">{n.authorName || "Guest"}</span>
                      <span className="text-accent ml-1 font-medium">
                        {n.type === "changelog"
                          ? "mentioned you in changelog."
                          : "mentioned you in feedback."}
                      </span>
                    </div>
                    <div className="text-xs text-accent">
                      {relativeTime(
                        typeof n.createdAt === "string"
                          ? n.createdAt
                          : n.createdAt.toISOString(),
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  )
})

NotificationsPanel.displayName = "NotificationsPanel"

export default NotificationsPanel
