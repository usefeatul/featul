import { randomUUID } from "node:crypto"
import { and, eq, inArray, sql } from "drizzle-orm"
import { post, postMerge, postTag, tag, user, vote, widgetUser, workspace } from "@featul/db"
import { ACTIVITY_ACTIONS } from "../activity/actions"

type PostRow = typeof post.$inferSelect
type MergeRow = typeof postMerge.$inferSelect

type MergeMeta = {
  movedVotes?: number
  overlapVotes?: number
  addedUpvotes?: number
  sourceStatus?: string
  movedVoteIds?: string[]
  movedCommentIds?: string[]
  addedTagIds?: string[]
}

/**
 * How much of a merge can be put back.
 * full: it recorded what moved, by id. partial: an older merge that moved no vote rows, so only
 * the counts and the request come back; its comments and tags stay. none: moved vote rows
 * without recording which, so undoing it would double count.
 */
export type UnmergeKind = "full" | "partial" | "none"

export const UNMERGE_BLOCKED_MESSAGE = "This merge was made before it could be undone"

function readMeta(merge: MergeRow): MergeMeta {
  return (merge.metadata ?? {}) as MergeMeta
}

export function unmergeKind(merge: MergeRow): UnmergeKind {
  const meta = readMeta(merge)
  if (Array.isArray(meta.movedVoteIds)) return "full"
  if (typeof meta.movedVotes === "number" && meta.movedVotes > 0) return "none"
  return "partial"
}

/** The live merge that closed `source`: the one into the request it is a duplicate of. */
export async function findActiveMerge(db: any, source: PostRow): Promise<MergeRow | null> {
  if (!source.duplicateOfId) return null
  const [merge] = await db
    .select()
    .from(postMerge)
    .where(and(eq(postMerge.sourcePostId, source.id), eq(postMerge.targetPostId, source.duplicateOfId)))
    .limit(1)
  return merge ?? null
}

/** A list of ids as one SQL value: Drizzle would spread a JS array into separate values. */
const ids = (list: string[]) => sql`(select jsonb_array_elements_text(${JSON.stringify(list)}::jsonb))`

/** Comments that go back: the ones the merge moved, and replies written to them since. */
const commentsBack = (sourceId: string, targetId: string, commentIds: string[]) => sql`comments_back as (
    select c.id from comment c where c.post_id = ${targetId} and c.id in ${ids(commentIds)}
    union
    select c.id from comment c join comments_back cb on c.parent_id = cb.id where c.post_id = ${targetId}
  )`

export type UnmergePreview = {
  kind: UnmergeKind
  mergedAt: string
  /** The request that stays, with its votes now and after. */
  stays: { id: string; title: string; slug: string; roadmapStatus: string | null; isPrivate: boolean; upvotes: number; upvotesAfter: number }
  /** The closed request that opens again. */
  opens: { id: string; title: string; slug: string; roadmapStatus: string | null; isPrivate: boolean; upvotes: number }
  votesBack: number
  overlap: number
  commentsBack: number
  commentsSince: number
  tagsRemoved: { id: string; name: string; slug: string; color: string | null }[]
  recipients: number
}

export async function getUnmergePreview(db: any, source: PostRow, target: PostRow, merge: MergeRow, actorUserId: string): Promise<UnmergePreview> {
  const meta = readMeta(merge)
  const kind = unmergeKind(merge)
  const voteIds = kind === "full" ? meta.movedVoteIds ?? [] : []
  const commentIds = kind === "full" ? meta.movedCommentIds ?? [] : []
  const tagIds = kind === "full" ? meta.addedTagIds ?? [] : []

  const [counts, tagsRemoved, recipients] = await Promise.all([
    db.execute(sql`with recursive ${commentsBack(source.id, target.id, commentIds)}
      select
        (select count(*)::int from vote where post_id = ${target.id} and id in ${ids(voteIds)}) as "votesBack",
        (select count(*)::int from vote where id in ${ids(voteIds)}) as "votesKept",
        (select count(*)::int from comments_back) as "commentsBack",
        (select count(*)::int from comment where post_id = ${target.id} and created_at > ${new Date(merge.createdAt).toISOString()}::timestamp
          and id not in (select id from comments_back)) as "commentsSince"`),
    tagIds.length > 0
      ? db
          .select({ id: tag.id, name: tag.name, slug: tag.slug, color: tag.color })
          .from(postTag)
          .innerJoin(tag, eq(postTag.tagId, tag.id))
          .where(and(eq(postTag.postId, target.id), inArray(postTag.tagId, tagIds)))
      : [],
    collectReturningRecipients(db, source, voteIds, actorUserId),
  ])

  const row = counts.rows[0] as { votesBack: number; votesKept: number; commentsBack: number; commentsSince: number }
  const votesBack = Number(row.votesBack) || 0
  const lost = Math.max(0, voteIds.length - (Number(row.votesKept) || 0))
  const imported = importedVotes(meta, source, kind)
  const targetVotes = Math.max(0, Number(target.upvotes) || 0)

  return {
    kind,
    mergedAt: new Date(merge.createdAt).toISOString(),
    stays: {
      id: target.id,
      title: target.title,
      slug: target.slug,
      roadmapStatus: target.roadmapStatus ?? null,
      isPrivate: target.isPrivate,
      upvotes: targetVotes,
      upvotesAfter: Math.max(0, targetVotes - votesBack - imported),
    },
    opens: {
      id: source.id,
      title: source.title,
      slug: source.slug,
      roadmapStatus: source.roadmapStatus ?? null,
      isPrivate: source.isPrivate,
      upvotes: Math.max(0, (Number(source.upvotes) || 0) - lost),
    },
    votesBack,
    overlap: Number(meta.overlapVotes) || 0,
    commentsBack: Number(row.commentsBack) || 0,
    commentsSince: Number(row.commentsSince) || 0,
    tagsRemoved: tagsRemoved as UnmergePreview["tagsRemoved"],
    recipients: recipients.length,
  }
}

/** Votes the merge added without vote rows, such as imported counts. An older merge added the source's whole count. */
function importedVotes(meta: MergeMeta, source: PostRow, kind: UnmergeKind) {
  const added = typeof meta.addedUpvotes === "number" ? meta.addedUpvotes : Math.max(0, Number(source.upvotes) || 0)
  const moved = kind === "full" ? meta.movedVoteIds?.length ?? 0 : 0
  return Math.max(0, added - moved)
}

/** People to tell the request is back: whoever's vote goes back to it, and its author. */
export async function collectReturningRecipients(db: any, source: PostRow, voteIds: string[], actorUserId: string) {
  const emails = new Set<string>()
  const add = (value: unknown) => {
    const email = String(value || "").trim().toLowerCase()
    if (email) emails.add(email)
  }
  if (source.authorId && source.authorId !== actorUserId) {
    const [author] = await db.select({ email: user.email }).from(user).where(eq(user.id, source.authorId)).limit(1)
    add(author?.email)
  }
  if (source.widgetUserId) {
    const [author] = await db.select({ email: widgetUser.email }).from(widgetUser).where(eq(widgetUser.id, source.widgetUserId)).limit(1)
    add(author?.email)
  }
  if (voteIds.length > 0) {
    const [users, widgetUsers] = await Promise.all([
      db
        .select({ email: user.email, id: user.id })
        .from(vote)
        .innerJoin(user, eq(vote.userId, user.id))
        .where(inArray(vote.id, voteIds)),
      db
        .select({ email: widgetUser.email })
        .from(vote)
        .innerJoin(widgetUser, eq(vote.widgetUserId, widgetUser.id))
        .where(inArray(vote.id, voteIds)),
    ])
    for (const row of users as Array<{ email: string; id: string }>) if (row.id !== actorUserId) add(row.email)
    for (const row of widgetUsers as Array<{ email: string | null }>) add(row.email)
  }
  return Array.from(emails)
}

export type UnmergeResult = { votesBack: number; commentsBack: number; tagsRemoved: number }

/**
 * Puts a merge back in one transaction: the votes and comments it moved (and replies to those
 * comments) return, the tags it added come off, both counts are fixed and the closed request
 * opens again. Returns null when the merge is no longer live.
 */
export async function unmergePost(
  db: any,
  input: { source: PostRow; target: PostRow; merge: MergeRow; workspaceId: string; userId: string },
): Promise<UnmergeResult | null> {
  const { source, target, merge, userId } = input
  const kind = unmergeKind(merge)
  if (kind === "none") return null
  const meta = readMeta(merge)
  const s = source.id
  const t = target.id
  const voteIds = kind === "full" ? meta.movedVoteIds ?? [] : []
  const commentIds = kind === "full" ? meta.movedCommentIds ?? [] : []
  const tagIds = kind === "full" ? meta.addedTagIds ?? [] : []
  const imported = importedVotes(meta, source, kind)
  const sourceStatus = meta.sourceStatus && meta.sourceStatus !== "archived" ? meta.sourceStatus : "published"

  const results = await db.batch([
    db.execute(sql`select id from post where id in (${s}, ${t}) order by id for update`),
    db.execute(sql`with recursive guard as (select 1 as ok from post_merge pm, post src
        where pm.id = ${merge.id} and src.id = ${s} and src.duplicate_of_id = ${t}),
      vote_ids as (select jsonb_array_elements_text(${JSON.stringify(voteIds)}::jsonb) as id),
      returned_votes as (update vote v set post_id = ${s}, updated_at = now()
        where v.id in (select id from vote_ids) and v.post_id = ${t} and exists(select 1 from guard)
          and not exists(select 1 from vote sv where sv.post_id = ${s} and (
            (v.user_id is not null and sv.user_id = v.user_id)
            or (v.widget_user_id is not null and sv.widget_user_id = v.widget_user_id)
            or (v.fingerprint is not null and sv.fingerprint = v.fingerprint)))
        returning v.id),
      lost_votes as (select id from vote_ids vi where not exists(select 1 from vote v where v.id = vi.id)),
      ${commentsBack(s, t, commentIds)},
      returned_comments as (update comment set post_id = ${s}
        where id in (select id from comments_back) and exists(select 1 from guard) returning id),
      removed_tags as (delete from post_tag where post_id = ${t} and tag_id in ${ids(tagIds)}
        and exists(select 1 from guard) returning tag_id),
      target_row as (update post set
          upvotes = greatest(0, coalesce(upvotes, 0) - (select count(*) from returned_votes) - ${imported}),
          updated_at = now()
        where id = ${t} and exists(select 1 from guard) returning id),
      source_row as (update post set status = ${sourceStatus}, duplicate_of_id = null,
          upvotes = greatest(0, coalesce(upvotes, 0) - (select count(*) from lost_votes)), updated_at = now()
        where id = ${s} and exists(select 1 from guard) returning id),
      dropped as (delete from post_merge where id = ${merge.id} and exists(select 1 from guard) returning id),
      counts as (select
          (select count(*)::int from returned_votes) as votes_back,
          (select count(*)::int from returned_comments) as comments_back,
          (select count(*)::int from removed_tags) as tags_removed),
      logged as (insert into activity_log (id, workspace_id, user_id, action, action_type, entity, entity_id, title, metadata)
        select ${randomUUID()}, ${input.workspaceId}, ${userId}, ${ACTIVITY_ACTIONS.POST_UNMERGED}, 'update', 'post', ${t}, ${target.title},
          json_build_object('sourcePostId', ${s}::text, 'sourcePostTitle', ${source.title}::text,
            'votesBack', counts.votes_back, 'commentsBack', counts.comments_back)
        from guard, counts returning id)
      select exists(select 1 from dropped) as ok, counts.votes_back as "votesBack",
        counts.comments_back as "commentsBack", counts.tags_removed as "tagsRemoved"
      from counts`),
    db.execute(sql`update post p set comment_count = (select count(*)::int from comment c where c.post_id = p.id and c.status = 'published')
      where p.id in (${s}, ${t})`),
  ])

  const row = results[1].rows[0] as { ok: boolean; votesBack: number; commentsBack: number; tagsRemoved: number } | undefined
  if (!row?.ok) return null
  return {
    votesBack: Number(row.votesBack) || 0,
    commentsBack: Number(row.commentsBack) || 0,
    tagsRemoved: Number(row.tagsRemoved) || 0,
  }
}

/** Tells the people who followed the closed request that it is back on its own. */
export async function notifyUnmergedVoters(db: any, recipients: string[], source: PostRow, target: PostRow, workspaceId: string) {
  if (recipients.length === 0 || source.isPrivate) return
  try {
    const [ws] = await db
      .select({ name: workspace.name, slug: workspace.slug })
      .from(workspace)
      .where(eq(workspace.id, workspaceId))
      .limit(1)
    if (!ws?.slug) return
    const { sendPostUnmergedEmail } = await import("@featul/auth")
    const payload = {
      workspaceName: ws.name || ws.slug,
      sourceTitle: source.title,
      targetTitle: target.title,
      sourceUrl: `https://${ws.slug}.featul.com/board/p/${source.slug}`,
    }
    await Promise.allSettled(
      recipients.map((to) =>
        sendPostUnmergedEmail(to, payload).catch((error) => {
          console.error(`Unmerged email failed for ${to}:`, error)
        }),
      ),
    )
  } catch (error) {
    console.error("Unmerged voters notification error:", error)
  }
}
