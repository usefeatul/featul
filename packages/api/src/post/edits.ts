import { and, desc, eq } from "drizzle-orm"
import { activityLog, db } from "@featul/db"
import { ACTIVITY_ACTIONS } from "../activity/actions"

type Metadata = Record<string, unknown> | null | undefined

/** Set or clear `metadata.format`. `undefined` leaves it as it is. */
export function withDescriptionFormat<T extends Metadata>(
  metadata: T,
  format: "markdown" | "plain" | undefined,
): T | undefined {
  if (!format) return metadata
  const next: Record<string, unknown> = { ...(metadata || {}) }
  if (format === "markdown") next.format = "markdown"
  else delete next.format
  return (Object.keys(next).length > 0 ? next : undefined) as T | undefined
}

/** How long a run of autosaves counts as one edit in the activity log. */
const FOLD_WINDOW_MS = 10 * 60 * 1000

/** A logged edit that only touched the title or description. */
function isTextEdit(metadata: Record<string, unknown>) {
  return (
    !metadata.fromStatus &&
    !metadata.toBoardName &&
    !metadata.hasTagsChange &&
    !metadata.imagesAdded &&
    !metadata.imagesRemoved
  )
}

/** One field's before/after across the folded edits. Both drop out when it ends where it began. */
function foldField(
  metadata: Record<string, unknown>,
  previousKey: string,
  nextKey: string,
  before: string | null,
  after: string | null | undefined,
) {
  const changedNow = after !== undefined && after !== before
  const changedEarlier = Boolean(metadata[`has${previousKey.slice("previous".length)}Change`])
  if (!changedNow && !changedEarlier) return { changed: false }
  const previous = changedEarlier ? (metadata[previousKey] as string | null | undefined) ?? before : before
  const next = changedNow ? after : (metadata[nextKey] as string | null | undefined)
  if ((previous ?? "") === (next ?? "")) return { changed: false }
  return { changed: true, previous, next }
}

/**
 * Merge a title or description autosave into the same person's last text-only edit when it
 * was made in the past few minutes. Returns false when there's nothing recent to fold into.
 */
export async function foldTextEdit(
  database: typeof db,
  {
    postId,
    userId,
    existingPost,
    title,
    content,
    nextTitle,
  }: {
    postId: string
    userId: string
    existingPost: { title: string; content: string | null }
    title?: string
    content?: string
    nextTitle: string
  },
): Promise<boolean> {
  const [last] = await database
    .select({
      id: activityLog.id,
      action: activityLog.action,
      userId: activityLog.userId,
      metadata: activityLog.metadata,
      createdAt: activityLog.createdAt,
    })
    .from(activityLog)
    .where(and(eq(activityLog.entity, "post"), eq(activityLog.entityId, postId)))
    .orderBy(desc(activityLog.createdAt))
    .limit(1)

  if (!last || last.userId !== userId || last.action !== ACTIVITY_ACTIONS.POST_UPDATED) return false
  if (Date.now() - new Date(last.createdAt).getTime() > FOLD_WINDOW_MS) return false
  const metadata = (last.metadata ?? {}) as Record<string, unknown>
  if (!isTextEdit(metadata)) return false

  const titleFold = foldField(metadata, "previousTitle", "nextTitle", existingPost.title, title)
  const contentFold = foldField(metadata, "previousContent", "nextContent", existingPost.content, content)

  await database
    .update(activityLog)
    .set({
      title: nextTitle,
      createdAt: new Date(),
      metadata: {
        ...metadata,
        previousTitle: titleFold.changed ? titleFold.previous : undefined,
        nextTitle: titleFold.changed ? titleFold.next : undefined,
        previousContent: contentFold.changed ? contentFold.previous : undefined,
        nextContent: contentFold.changed ? contentFold.next : undefined,
        hasTitleChange: titleFold.changed,
        hasContentChange: contentFold.changed,
      },
    })
    .where(eq(activityLog.id, last.id))

  return true
}
