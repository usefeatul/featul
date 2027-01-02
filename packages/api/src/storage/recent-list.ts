import { board, changelogEntry, helpArticle } from "@featul/db"
import { desc, eq } from "drizzle-orm"
import { recentImagesOf, type RecentImage } from "./recent"

/** How many of the latest updates, and of the latest articles, are read. */
const DOCUMENTS = 40

/** Pictures a workspace lately used in its updates and help articles. */
export async function listRecentImages(db: any, workspaceId: string): Promise<RecentImage[]> {
  const [entries, articles] = await Promise.all([
    db
      .select({ content: changelogEntry.content, cover: changelogEntry.coverImage, updatedAt: changelogEntry.updatedAt })
      .from(changelogEntry)
      .innerJoin(board, eq(changelogEntry.boardId, board.id))
      .where(eq(board.workspaceId, workspaceId))
      .orderBy(desc(changelogEntry.updatedAt))
      .limit(DOCUMENTS),
    db
      .select({ content: helpArticle.content, updatedAt: helpArticle.updatedAt })
      .from(helpArticle)
      .where(eq(helpArticle.workspaceId, workspaceId))
      .orderBy(desc(helpArticle.updatedAt))
      .limit(DOCUMENTS),
  ])
  return recentImagesOf([...entries, ...articles])
}
