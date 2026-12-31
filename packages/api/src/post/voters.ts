import { createHash } from "node:crypto"
import { and, desc, eq, inArray, isNotNull, lte, sql } from "drizzle-orm"
import { board, db, post, user, vote, widgetUser } from "@featul/db"
import { requirePostAccess } from "./access"

export type RecentVoter = { id: string; name: string; image: string | null; seed: string }

export type VoterSummary = {
  /** The latest upvoters, newest first. */
  voters: RecentVoter[]
  /** Every account that has upvoted, so the team can see who is already counted. */
  userIds: string[]
}

export const RECENT_VOTER_LIMIT = 4

/** Picks a person's generated avatar without handing out ids or fingerprints. */
export function avatarSeed(identity: string) {
  return createHash("sha256").update(identity).digest("hex")
}

/**
 * Who upvoted a post. This is team-only, so anyone who is not an active member
 * of the workspace gets an empty result.
 */
export async function listRecentVoters(database: typeof db, postId: string, userId: string | null): Promise<VoterSummary> {
  const target = await requirePostAccess(database, postId, userId, { allowUnpublishedForMembers: true })
  if (!target.member) return { voters: [], userIds: [] }

  const upvotes = and(eq(vote.postId, postId), eq(vote.type, "upvote"))
  const [rows, accounts] = await Promise.all([
    database
      .select({
        id: vote.id,
        userId: vote.userId,
        widgetUserId: vote.widgetUserId,
        fingerprint: vote.fingerprint,
        name: sql<string | null>`coalesce(${widgetUser.name}, ${user.name})`,
        image: sql<string | null>`coalesce(${widgetUser.image}, ${user.image})`,
      })
      .from(vote)
      .leftJoin(user, eq(vote.userId, user.id))
      .leftJoin(widgetUser, eq(vote.widgetUserId, widgetUser.id))
      .where(upvotes)
      .orderBy(desc(vote.createdAt), desc(vote.id))
      .limit(RECENT_VOTER_LIMIT),
    database.select({ userId: vote.userId }).from(vote).where(and(upvotes, isNotNull(vote.userId))),
  ])

  return {
    voters: rows.map((row) => ({
      id: row.id,
      name: row.name?.trim() || "Guest",
      image: row.image || null,
      seed: avatarSeed(row.userId || row.widgetUserId || row.fingerprint || row.id),
    })),
    userIds: accounts.flatMap((row) => (row.userId ? [row.userId] : [])),
  }
}

/** How many upvoters the public portal shows beside a post. */
export const PUBLIC_VOTER_LIMIT = 5

/**
 * The latest upvoters of each post, for the public portal, newest first.
 * Callers pass posts that are already public. On a board that hides who its
 * people are, every voter comes back as a nameless gradient.
 */
export async function listPublicVoters(
  database: typeof db,
  postIds: string[],
  limit = PUBLIC_VOTER_LIMIT,
): Promise<Record<string, RecentVoter[]>> {
  const ids = [...new Set(postIds)].filter(Boolean)
  if (ids.length === 0) return {}

  const ranked = database
    .select({
      id: sql<string>`${vote.id}`.as("voter_id"),
      postId: sql<string>`${vote.postId}`.as("voter_post_id"),
      identity: sql<string>`coalesce(${vote.userId}, ${vote.widgetUserId}, ${vote.fingerprint}, ${vote.id})`.as("voter_identity"),
      name: sql<string | null>`coalesce(${widgetUser.name}, ${user.name})`.as("voter_name"),
      image: sql<string | null>`coalesce(${widgetUser.image}, ${user.image})`.as("voter_image"),
      hidden: sql<boolean>`${board.hidePublicMemberIdentity}`.as("voter_hidden"),
      rank: sql<number>`row_number() over (partition by ${vote.postId} order by ${vote.createdAt} desc, ${vote.id} desc)`.as("voter_rank"),
    })
    .from(vote)
    .innerJoin(post, eq(vote.postId, post.id))
    .innerJoin(board, eq(post.boardId, board.id))
    .leftJoin(user, eq(vote.userId, user.id))
    .leftJoin(widgetUser, eq(vote.widgetUserId, widgetUser.id))
    .where(and(inArray(vote.postId, ids), eq(vote.type, "upvote")))
    .as("ranked")

  const rows = await database.select().from(ranked).where(lte(ranked.rank, limit)).orderBy(ranked.postId, ranked.rank)

  const byPost: Record<string, RecentVoter[]> = {}
  for (const row of rows) {
    const list = (byPost[row.postId] ??= [])
    list.push({
      id: row.id,
      name: row.hidden ? "Someone" : row.name?.trim() || "Guest",
      image: row.hidden ? null : row.image || null,
      seed: avatarSeed(row.identity),
    })
  }
  return byPost
}
