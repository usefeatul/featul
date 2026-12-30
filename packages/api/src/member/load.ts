import { activityLog, board, comment, post } from "@featul/db"
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm"
import {
  matchesActivityFilters,
  normalizeActivityStatus,
  readActivityStatus,
  type ActivityCategory,
} from "../member/activity"

type Database = typeof import("@featul/db").db

type ActivityLogRow = {
  id: string
  type: string
  title: string | null
  entity: string
  entityId: string
  createdAt: Date | string | null
  metadata: unknown
}

export type MemberActivityPageItem = {
  id: string
  type: string
  title?: string
  entity?: string
  entityId: string
  createdAt: Date | string | null
  metadata?: unknown
  status?: string
  /** The start of the comment this row is about, while the comment still exists. */
  excerpt?: string
  /** The request this row is about, as it stands now. */
  post?: MemberActivityPost
}

export type MemberActivityPost = {
  slug: string
  title: string
  upvotes: number
  status: string | null
  boardName: string
  boardSlug: string
}

export type MemberActivityPage = {
  items: MemberActivityPageItem[]
  nextCursor: string | null
}

interface LoadMemberActivityPageInput {
  database: Database
  workspaceId: string
  memberUserId: string
  cursor?: string
  limit?: number
  categoryFilter?: ActivityCategory
  statusFilter?: string
}

export async function loadMemberActivityPage({
  database,
  workspaceId,
  memberUserId,
  cursor,
  limit = 20,
  categoryFilter = "all",
  statusFilter,
}: LoadMemberActivityPageInput): Promise<MemberActivityPage> {
  const safeLimit = Math.min(Math.max(Number(limit || 20), 1), 50)
  const batchSize = Math.min(Math.max(safeLimit * 3, safeLimit + 1), 100)
  const normalizedStatusFilter = normalizeActivityStatus(statusFilter)
  let cursorDate = cursor ? new Date(cursor) : null
  const matchedRows: ActivityLogRow[] = []
  let hasMore = false

  while (matchedRows.length < safeLimit + 1) {
    const rows = await database
      .select({
        id: activityLog.id,
        type: activityLog.action,
        title: activityLog.title,
        entity: activityLog.entity,
        entityId: activityLog.entityId,
        createdAt: activityLog.createdAt,
        metadata: activityLog.metadata,
      })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, workspaceId),
          eq(activityLog.userId, memberUserId),
          ...(cursorDate ? [lt(activityLog.createdAt, cursorDate)] : []),
        ),
      )
      .orderBy(sql`${activityLog.createdAt} desc`)
      .limit(batchSize)

    if (rows.length === 0) break

    for (const row of rows) {
      if (matchesActivityFilters(row, categoryFilter, normalizedStatusFilter ?? undefined)) {
        matchedRows.push(row)
        if (matchedRows.length >= safeLimit + 1) break
      }
    }

    if (matchedRows.length >= safeLimit + 1) {
      hasMore = true
      break
    }

    if (rows.length < batchSize) break

    const lastRowCreatedAt = rows[rows.length - 1]?.createdAt
    if (!lastRowCreatedAt) break
    cursorDate = new Date(lastRowCreatedAt)
  }

  const pageRows = matchedRows.slice(0, safeLimit)
  const [excerpts, posts] = await Promise.all([
    loadExcerpts(database, pageRows),
    loadPosts(database, workspaceId, pageRows),
  ])

  const items = pageRows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title ?? undefined,
    entity: row.entity || undefined,
    entityId: row.entityId,
    createdAt: row.createdAt,
    metadata: row.metadata ?? undefined,
    status: readActivityStatus(row.metadata) ?? undefined,
    excerpt: excerpts.get(row.entityId),
    post: posts.get(postIdOf(row) ?? ""),
  }))

  const lastCreatedAt = items[items.length - 1]?.createdAt

  return {
    items,
    nextCursor:
      hasMore && lastCreatedAt ? new Date(lastCreatedAt).toISOString() : null,
  }
}

const EXCERPT_LENGTH = 400
/** Rows that show what was written. */
const QUOTED_ACTIONS = new Set(["comment_created", "comment_updated"])

async function loadExcerpts(database: Database, rows: ActivityLogRow[]) {
  const ids = [...new Set(rows.filter((row) => QUOTED_ACTIONS.has(row.type)).map((row) => row.entityId))]
  if (ids.length === 0) return new Map<string, string>()
  const found = await database
    .select({ id: comment.id, content: comment.content })
    .from(comment)
    .where(and(inArray(comment.id, ids), eq(comment.status, "published")))
  return new Map(found.map((row) => [row.id, row.content.slice(0, EXCERPT_LENGTH)]))
}

/** Post rows point at the post itself; comment rows name it in their metadata. */
function postIdOf(row: ActivityLogRow): string | null {
  if (row.entity === "post") return row.entityId
  if (row.entity !== "comment") return null
  const postId = (row.metadata as { postId?: unknown } | null)?.postId
  return typeof postId === "string" ? postId : null
}

async function loadPosts(database: Database, workspaceId: string, rows: ActivityLogRow[]) {
  const ids = [...new Set(rows.map(postIdOf).filter((id): id is string => Boolean(id)))]
  if (ids.length === 0) return new Map<string, MemberActivityPost>()
  const found = await database
    .select({
      id: post.id,
      slug: post.slug,
      title: post.title,
      upvotes: post.upvotes,
      status: post.roadmapStatus,
      boardName: board.name,
      boardSlug: board.slug,
    })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(inArray(post.id, ids), eq(board.workspaceId, workspaceId)))
  return new Map(
    found.map(({ id, ...rest }) => [id, { ...rest, upvotes: Number(rest.upvotes || 0) }]),
  )
}

export type MemberActivitySlot = { at: string; count: number }

/** A year of squares is more than the widest heatmap draws. */
const HEATMAP_DAYS = 41 * 7

/**
 * How often a member acted, in quarter hours. Coarse enough to stay small, fine
 * enough for the reader to put each one on their own calendar day in any timezone.
 */
export async function loadMemberActivitySlots(
  database: Database,
  workspaceId: string,
  memberUserId: string,
): Promise<MemberActivitySlot[]> {
  const slot = sql<number>`floor(extract(epoch from ${activityLog.createdAt}) / 900)`
  const rows = await database
    .select({ slot, total: sql<number>`count(*)` })
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.userId, memberUserId),
        gte(activityLog.createdAt, new Date(Date.now() - HEATMAP_DAYS * 86_400_000)),
      ),
    )
    .groupBy(slot)
  return rows.map((row) => ({
    at: new Date(Number(row.slot) * 900_000).toISOString(),
    count: Number(row.total),
  }))
}
