import { db } from "@featul/db"
import { listPublicVoters } from "@featul/api/post/voters"
import type { RecentVoter } from "@featul/api/post/voters"

/** Adds each public post's latest upvoters, in one query for the whole list. */
export async function withPublicVoters<T extends { id: string }>(items: T[]): Promise<Array<T & { publicVoters: RecentVoter[] }>> {
  const voters = await listPublicVoters(db, items.map((item) => item.id))
  return items.map((item) => ({ ...item, publicVoters: voters[item.id] ?? [] }))
}
