import { createHash } from "node:crypto"
import { and, desc, eq, isNotNull, sql } from "drizzle-orm"
import { db, user, vote, widgetUser } from "@featul/db"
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
