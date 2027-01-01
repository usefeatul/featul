import { randomUUID } from "node:crypto"
import { and, eq, inArray, sql } from "drizzle-orm"
import { board, comment, post, postTag, tag, workspace } from "@featul/db"
import { ACTIVITY_ACTIONS } from "../activity/actions"
import { collectRecipientEmails } from "../status/notify"

type PostRow = typeof post.$inferSelect

export const PRIVATE_MERGE_MESSAGE = "A team-only post can't be merged into a public one, its comments would become public"

/** Merging moves comments to the target, so a private source needs a private target. */
export const mergeWouldPublish = (source: Pick<PostRow, "isPrivate">, target: Pick<PostRow, "isPrivate">) =>
  source.isPrivate && !target.isPrivate

export type MergeResult = {
  id: string
  movedVotes: number
  overlapVotes: number
  movedComments: number
  addedTags: number
  upvotes: number
}

/** A source vote overlaps when the same person already voted on the target: it would break a unique index if moved. */
const overlapVotes = (sourceId: string, targetId: string) => sql`select sv.id from vote sv
  where sv.post_id = ${sourceId} and exists(select 1 from vote tv where tv.post_id = ${targetId} and (
    (sv.user_id is not null and tv.user_id = sv.user_id)
    or (sv.widget_user_id is not null and tv.widget_user_id = sv.widget_user_id)
    or (sv.fingerprint is not null and tv.fingerprint = sv.fingerprint)))`

/**
 * Merges `sourcePost` into `targetPost` in one transaction: vote rows move (someone who voted
 * on both counts once), comments and missing tags move, and the source is archived as the
 * target's duplicate. Returns null when either post is already merged, or the two already are.
 * Callers check that both posts belong to `workspaceId` and that `userId` can moderate it.
 */
export async function mergePostInto(
  db: any,
  input: {
    sourcePost: PostRow
    targetPost: PostRow
    workspaceId: string
    userId: string
    mergeType: "merge_into" | "merge_here"
    reason?: string | null
    activityMetadata?: Record<string, unknown>
  },
): Promise<MergeResult | null> {
  const { sourcePost, targetPost, userId, mergeType } = input
  const s = sourcePost.id
  const t = targetPost.id
  const reason = input.reason || null
  const activity = {
    sourcePostId: s,
    sourcePostTitle: sourcePost.title,
    mergeType,
    reason,
    roadmapStatus: targetPost.roadmapStatus,
    ...input.activityMetadata,
  }

  const results = await db.batch([
    // Lock in id order, so two merges of the same pair queue rather than deadlock.
    db.execute(sql`select id from post where id in (${s}, ${t}) order by id for update`),
    db.execute(sql`with guard as (select 1 as ok from post src, post tgt
        where src.id = ${s} and tgt.id = ${t}
          and src.duplicate_of_id is null and tgt.duplicate_of_id is null
          and not exists(select 1 from post_merge pm where (pm.source_post_id = ${s} and pm.target_post_id = ${t})
            or (pm.source_post_id = ${t} and pm.target_post_id = ${s}))),
      overlap as (${overlapVotes(s, t)}),
      moved_votes as (update vote set post_id = ${t}, updated_at = now()
        where post_id = ${s} and id not in (select id from overlap) and exists(select 1 from guard) returning id),
      target_row as (update post set
          upvotes = greatest(0, coalesce(upvotes, 0) + (select coalesce(upvotes, 0) from post where id = ${s}) - (select count(*) from overlap)),
          updated_at = now()
        where id = ${t} and exists(select 1 from guard) returning upvotes),
      source_row as (update post set status = 'archived', duplicate_of_id = ${t}, updated_at = now()
        where id = ${s} and exists(select 1 from guard) returning id),
      moved_comments as (update comment set post_id = ${t}
        where post_id = ${s} and exists(select 1 from guard) returning id),
      added_tags as (insert into post_tag (id, post_id, tag_id)
        select gen_random_uuid()::text, ${t}, st.tag_id from post_tag st
        where st.post_id = ${s} and exists(select 1 from guard)
          and not exists(select 1 from post_tag tt where tt.post_id = ${t} and tt.tag_id = st.tag_id)
        on conflict do nothing returning tag_id),
      counts as (select
          (select count(*)::int from moved_votes) as moved_votes,
          (select count(*)::int from overlap) as overlap_votes,
          (select count(*)::int from moved_comments) as moved_comments,
          greatest(0, (select coalesce(upvotes, 0) from post where id = ${s}) - (select count(*) from overlap))::int as added_upvotes,
          coalesce((select json_agg(id) from moved_votes), '[]'::json) as moved_vote_ids,
          coalesce((select json_agg(id) from moved_comments), '[]'::json) as moved_comment_ids,
          coalesce((select json_agg(tag_id) from added_tags), '[]'::json) as added_tag_ids),
      -- What moved, by id, so an unmerge can put exactly that back.
      merged as (insert into post_merge (id, source_post_id, target_post_id, merged_by, merge_type, reason, metadata)
        select ${randomUUID()}::text, ${s}::text, ${t}::text, ${userId}::text, ${mergeType}::text, ${reason}::text,
          json_build_object('consolidatedVotes', true, 'transferredComments', true, 'transferredTags', true,
            'movedVotes', counts.moved_votes, 'overlapVotes', counts.overlap_votes,
            'movedComments', counts.moved_comments, 'addedTagIds', counts.added_tag_ids,
            'addedUpvotes', counts.added_upvotes, 'sourceStatus', ${sourcePost.status || "published"}::text,
            'movedVoteIds', counts.moved_vote_ids, 'movedCommentIds', counts.moved_comment_ids)
        from guard, counts returning id),
      logged as (insert into activity_log (id, workspace_id, user_id, action, action_type, entity, entity_id, title, metadata)
        select ${randomUUID()}, ${input.workspaceId}, ${userId}, ${ACTIVITY_ACTIONS.POST_MERGED}, 'update', 'post', ${t}, ${targetPost.title},
          (${JSON.stringify(activity)}::jsonb || jsonb_build_object('movedVotes', counts.moved_votes, 'overlapVotes', counts.overlap_votes))::json
        from guard, counts returning id)
      select (select id from merged) as id, counts.moved_votes as "movedVotes", counts.overlap_votes as "overlapVotes",
        counts.moved_comments as "movedComments", json_array_length(counts.added_tag_ids) as "addedTags",
        (select upvotes from target_row) as upvotes
      from counts`),
    // Recount both, so the moved comments show on the target's count.
    db.execute(sql`update post p set comment_count = (select count(*)::int from comment c where c.post_id = p.id and c.status = 'published')
      where p.id in (${s}, ${t})`),
  ])

  const row = results[1].rows[0] as (Omit<MergeResult, "id"> & { id: string | null }) | undefined
  if (!row?.id) return null
  return {
    id: row.id,
    movedVotes: Number(row.movedVotes) || 0,
    overlapVotes: Number(row.overlapVotes) || 0,
    movedComments: Number(row.movedComments) || 0,
    addedTags: Number(row.addedTags) || 0,
    upvotes: Number(row.upvotes) || 0,
  }
}

type PreviewTag = { id: string; name: string; slug: string; color: string | null }

/** One side of a merge, as the check step shows it. Direction is the client's choice, so both sides come back. */
export type MergePreviewSide = {
  id: string
  title: string
  slug: string
  status: string
  roadmapStatus: string | null
  isPrivate: boolean
  boardName: string
  upvotes: number
  comments: number
  tags: PreviewTag[]
  /** People who would get the "now tracked in" email if this side closed. */
  recipients: number
}

export type MergePreview = {
  current: MergePreviewSide
  other: MergePreviewSide
  /** People who voted on both: they count once after the merge, whichever way it goes. */
  overlap: number
}

async function previewSide(db: any, row: PostRow, boardName: string, actorUserId: string): Promise<MergePreviewSide> {
  const [[comments], tags, recipients] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(comment)
      .where(and(eq(comment.postId, row.id), eq(comment.status, "published"))),
    db
      .select({ id: tag.id, name: tag.name, slug: tag.slug, color: tag.color })
      .from(postTag)
      .innerJoin(tag, eq(postTag.tagId, tag.id))
      .where(eq(postTag.postId, row.id)),
    collectRecipientEmails(db, row.id, row.authorId ?? null, row.widgetUserId ?? null, actorUserId),
  ])
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    status: row.status || "published",
    roadmapStatus: row.roadmapStatus ?? null,
    isPrivate: row.isPrivate,
    boardName,
    upvotes: Math.max(0, Number(row.upvotes) || 0),
    comments: Number(comments?.count) || 0,
    tags: tags as PreviewTag[],
    recipients: recipients.length,
  }
}

export async function getMergePreview(db: any, current: PostRow, other: PostRow, actorUserId: string): Promise<MergePreview> {
  const boards = (await db
    .select({ id: board.id, name: board.name })
    .from(board)
    .where(inArray(board.id, [current.boardId, other.boardId]))) as Array<{ id: string; name: string }>
  const boardName = (id: string) => boards.find((b) => b.id === id)?.name || ""
  const [currentSide, otherSide, overlap] = await Promise.all([
    previewSide(db, current, boardName(current.boardId), actorUserId),
    previewSide(db, other, boardName(other.boardId), actorUserId),
    db.execute(sql`select count(*)::int as count from (${overlapVotes(current.id, other.id)}) o`),
  ])
  return { current: currentSide, other: otherSide, overlap: Number(overlap.rows[0]?.count) || 0 }
}

/**
 * Emails everyone who followed `source` that it now lives in `target`. Recipients are read
 * before the merge moves the votes, so call `collectMergeRecipients` first.
 */
export async function collectMergeRecipients(db: any, source: PostRow, actorUserId: string) {
  return collectRecipientEmails(db, source.id, source.authorId ?? null, source.widgetUserId ?? null, actorUserId)
}

export async function notifyMergedVoters(db: any, recipients: string[], source: PostRow, target: PostRow, workspaceId: string) {
  // The email links to the portal, where a team-only post does not exist.
  if (recipients.length === 0 || target.isPrivate) return
  try {
    const [ws] = await db
      .select({ name: workspace.name, slug: workspace.slug })
      .from(workspace)
      .where(eq(workspace.id, workspaceId))
      .limit(1)
    if (!ws?.slug) return
    const { sendPostMergedEmail } = await import("@featul/auth")
    const payload = {
      workspaceName: ws.name || ws.slug,
      sourceTitle: source.title,
      targetTitle: target.title,
      targetUrl: `https://${ws.slug}.featul.com/board/p/${target.slug}`,
    }
    await Promise.allSettled(
      recipients.map((to) =>
        sendPostMergedEmail(to, payload).catch((error) => {
          console.error(`Merged email failed for ${to}:`, error)
        }),
      ),
    )
  } catch (error) {
    console.error("Merged voters notification error:", error)
  }
}
