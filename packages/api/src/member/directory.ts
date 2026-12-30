import { and, eq, gt, isNotNull, isNull, sql } from "drizzle-orm"
import {
  board,
  comment,
  post,
  user,
  vote,
  workspaceInvite,
  workspaceMember,
} from "@featul/db"

type Database = typeof import("@featul/db").db

export type DirectoryMember = {
  userId: string
  role: "admin" | "member" | "viewer"
  joinedAt: Date | null
  isActive: boolean
  name: string | null
  email: string | null
  image: string | null
  isOwner: boolean
}

export type DirectoryInvite = {
  id: string
  email: string
  role: "admin" | "member" | "viewer"
  invitedBy: string
  expiresAt: Date
  acceptedAt: Date | null
  createdAt: Date
}

export type MemberCounts = { posts: number; comments: number; upvotes: number }

/**
 * A workspace's active members, its owner among them, and the invites still
 * open. Check the viewer's membership before calling.
 */
export async function loadTeamDirectory(
  database: Database,
  ws: { id: string; ownerId: string },
): Promise<{ members: DirectoryMember[]; invites: DirectoryInvite[] }> {
  const rows = await database
    .select({
      userId: workspaceMember.userId,
      role: workspaceMember.role,
      joinedAt: workspaceMember.joinedAt,
      isActive: workspaceMember.isActive,
      name: user.name,
      email: user.email,
      image: user.image,
    })
    .from(workspaceMember)
    .innerJoin(user, eq(workspaceMember.userId, user.id))
    .where(and(eq(workspaceMember.workspaceId, ws.id), eq(workspaceMember.isActive, true)))

  const members: DirectoryMember[] = rows.map((row) => ({
    ...row,
    isActive: row.isActive ?? true,
    isOwner: row.userId === ws.ownerId,
  }))

  // The owner might not be in the members table.
  if (!members.some((member) => member.userId === ws.ownerId)) {
    const [owner] = await database
      .select({ name: user.name, email: user.email, image: user.image })
      .from(user)
      .where(eq(user.id, ws.ownerId))
      .limit(1)
    if (owner) {
      members.unshift({
        userId: ws.ownerId,
        role: "admin",
        joinedAt: null,
        isActive: true,
        name: owner.name,
        email: owner.email,
        image: owner.image,
        isOwner: true,
      })
    }
  }

  const invites = await database
    .select({
      id: workspaceInvite.id,
      email: workspaceInvite.email,
      role: workspaceInvite.role,
      invitedBy: workspaceInvite.invitedBy,
      expiresAt: workspaceInvite.expiresAt,
      acceptedAt: workspaceInvite.acceptedAt,
      createdAt: workspaceInvite.createdAt,
    })
    .from(workspaceInvite)
    .where(
      and(
        eq(workspaceInvite.workspaceId, ws.id),
        gt(workspaceInvite.expiresAt, new Date()),
        isNull(workspaceInvite.acceptedAt),
      ),
    )

  // Someone who has joined no longer counts as invited.
  const joined = new Set(members.map((member) => member.email?.toLowerCase()).filter(Boolean))
  return {
    members,
    invites: invites.filter((invite) => !joined.has(invite.email.toLowerCase())),
  }
}

/** Requests posted, comments written and upvotes cast, for every member at once. */
export async function loadMemberCounts(
  database: Database,
  workspaceId: string,
): Promise<Record<string, MemberCounts>> {
  const total = sql<number>`count(*)`
  const [posts, comments, postVotes, commentVotes] = await Promise.all([
    database
      .select({ userId: post.authorId, total })
      .from(post)
      .innerJoin(board, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, workspaceId), isNotNull(post.authorId)))
      .groupBy(post.authorId),
    database
      .select({ userId: comment.authorId, total })
      .from(comment)
      .innerJoin(post, eq(comment.postId, post.id))
      .innerJoin(board, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, workspaceId), isNotNull(comment.authorId)))
      .groupBy(comment.authorId),
    database
      .select({ userId: vote.userId, total })
      .from(vote)
      .innerJoin(post, eq(vote.postId, post.id))
      .innerJoin(board, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, workspaceId), isNotNull(vote.userId), isNull(vote.commentId)))
      .groupBy(vote.userId),
    database
      .select({ userId: vote.userId, total })
      .from(vote)
      .innerJoin(comment, eq(vote.commentId, comment.id))
      .innerJoin(post, eq(comment.postId, post.id))
      .innerJoin(board, eq(post.boardId, board.id))
      .where(and(eq(board.workspaceId, workspaceId), isNotNull(vote.userId), isNull(vote.postId)))
      .groupBy(vote.userId),
  ])

  const counts: Record<string, MemberCounts> = {}
  const add = (key: keyof MemberCounts, rows: { userId: string | null; total: number }[]) => {
    for (const row of rows) {
      if (!row.userId) continue
      const entry = (counts[row.userId] ??= { posts: 0, comments: 0, upvotes: 0 })
      entry[key] += Number(row.total)
    }
  }
  add("posts", posts)
  add("comments", comments)
  add("upvotes", postVotes)
  add("upvotes", commentVotes)
  return counts
}
