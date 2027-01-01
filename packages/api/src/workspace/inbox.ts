import { and, desc, eq, sql, type SQL } from "drizzle-orm"
import { board, comment, post, user } from "@featul/db"

/** Rows shown per section. The rest is a count and a link to the full list. */
export const INBOX_SECTION_LIMIT = 5
/** How far back a reply from someone outside the team still needs one from you. */
const REPLY_WINDOW_DAYS = 30
/** Pending requests this new show as "new requests". */
const NEW_WINDOW_DAYS = 7
/** Completed this recently and not in a published changelog entry: ready to announce. */
const ANNOUNCE_WINDOW_DAYS = 30

export type InboxRequest = {
  id: string
  slug: string
  title: string
  status: string | null
  upvotes: number
  /** When it came into this section: the reply's time, or the request's last change. */
  at: Date
  /** Reply rows: who is waiting on you. */
  by?: string | null
}

export type InboxSection = { items: InboxRequest[]; total: number }

export type RequestInbox = {
  reply: InboxSection
  review: InboxSection
  /** Pending requests from the last week, shown as one row. */
  fresh: number
  announce: InboxSection
  building: InboxSection
  /** Completed requests: out of the inbox for good. */
  settled: number
}

type Workspace = { id: string; ownerId: string }

function notSnoozed() {
  return sql`(${post.snoozedUntil} IS NULL OR ${post.snoozedUntil} <= NOW())`
}

function inWorkspace(ws: Workspace) {
  return and(eq(board.workspaceId, ws.id), eq(board.isSystem, false), notSnoozed())
}

function toRow(row: {
  id: string
  slug: string
  title: string
  status: string | null
  upvotes: number | null
  at: Date | string
  by?: string | null
}): InboxRequest {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    upvotes: Number(row.upvotes || 0),
    at: new Date(row.at),
    ...(row.by !== undefined ? { by: row.by } : {}),
  }
}

/** Requests in one state, newest change first, with how many there are in all. */
async function byStatus(db: any, ws: Workspace, where: SQL): Promise<InboxSection> {
  const rows: Array<Parameters<typeof toRow>[0] & { total: number | string }> = await db
    .select({
      id: post.id,
      slug: post.slug,
      title: post.title,
      status: post.roadmapStatus,
      upvotes: post.upvotes,
      at: post.updatedAt,
      total: sql<number>`count(*) over ()`,
    })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(inWorkspace(ws), where))
    .orderBy(desc(post.updatedAt))
    .limit(INBOX_SECTION_LIMIT)
  return { items: rows.map(toRow), total: Number(rows[0]?.total || 0) }
}

/**
 * Open requests whose latest public comment is from someone outside the team: they are waiting
 * on a reply. Once a teammate answers, the latest comment is theirs and the request leaves.
 */
async function awaitingReply(db: any, ws: Workspace): Promise<InboxSection> {
  const latest = db
    .selectDistinctOn([comment.postId], {
      postId: comment.postId,
      authorId: sql<string | null>`${comment.authorId}`.as("latest_author_id"),
      by: sql<string | null>`COALESCE(${user.name}, ${comment.authorName})`.as("latest_by"),
      at: sql<Date>`${comment.createdAt}`.as("latest_at"),
    })
    .from(comment)
    .innerJoin(post, eq(comment.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .leftJoin(user, eq(comment.authorId, user.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(comment.status, "published"),
        eq(comment.isInternal, false),
        sql`${comment.createdAt} > NOW() - (${REPLY_WINDOW_DAYS} * INTERVAL '1 day')`,
      ),
    )
    .orderBy(comment.postId, desc(comment.createdAt))
    .as("latest")

  const rows: Array<Parameters<typeof toRow>[0] & { total: number | string }> = await db
    .select({
      id: post.id,
      slug: post.slug,
      title: post.title,
      status: post.roadmapStatus,
      upvotes: post.upvotes,
      at: latest.at,
      by: latest.by,
      total: sql<number>`count(*) over ()`,
    })
    .from(latest)
    .innerJoin(post, eq(latest.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        inWorkspace(ws),
        sql`(${post.roadmapStatus} IS NULL OR ${post.roadmapStatus} NOT IN ('completed', 'closed'))`,
        sql`(${latest.authorId} IS NULL OR (${latest.authorId} <> ${ws.ownerId} AND NOT EXISTS (
          SELECT 1 FROM workspace_member wm
          WHERE wm.workspace_id = ${ws.id} AND wm.user_id = ${latest.authorId} AND wm.is_active = true
        )))`,
      ),
    )
    .orderBy(desc(latest.at))
    .limit(INBOX_SECTION_LIMIT)
  return { items: rows.map(toRow), total: Number(rows[0]?.total || 0) }
}

async function countWhere(db: any, ws: Workspace, where: SQL): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(and(inWorkspace(ws), where))
  return Number(row?.count || 0)
}

/**
 * What needs the team, section by section, for the sidebar inbox. Each section is capped, so a
 * workspace with thousands of requests loads the same few rows plus counts.
 */
export async function loadRequestInbox(db: any, ws: Workspace): Promise<RequestInbox> {
  const [reply, review, fresh, announce, building, settled] = await Promise.all([
    awaitingReply(db, ws),
    byStatus(db, ws, sql`${post.roadmapStatus} = 'review'`),
    countWhere(
      db,
      ws,
      sql`(${post.roadmapStatus} IS NULL OR ${post.roadmapStatus} = 'pending') AND ${post.createdAt} > NOW() - (${NEW_WINDOW_DAYS} * INTERVAL '1 day')`,
    ),
    byStatus(
      db,
      ws,
      sql`${post.roadmapStatus} = 'completed'
        AND ${post.updatedAt} > NOW() - (${ANNOUNCE_WINDOW_DAYS} * INTERVAL '1 day')
        AND NOT EXISTS (
          SELECT 1 FROM changelog_entry ce
          WHERE ce.status = 'published' AND ce.related_post_ids::jsonb @> jsonb_build_array(${post.id})
        )`,
    ),
    byStatus(db, ws, sql`${post.roadmapStatus} = 'progress'`),
    countWhere(db, ws, sql`${post.roadmapStatus} = 'completed'`),
  ])
  return { reply, review, fresh, announce, building, settled }
}
