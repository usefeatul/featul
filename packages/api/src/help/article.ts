import { and, eq, getTableColumns } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { helpArticle } from "@featul/db";

// Search fields are internal and can be as long as the article; keep them out of responses.
const {
  searchText: _searchText,
  headingVector: _headingVector,
  searchVector: _searchVector,
  ...columns
} = getTableColumns(helpArticle);

export const articleColumns = columns;

export type ArticleRow = Omit<typeof helpArticle.$inferSelect, "searchText" | "headingVector" | "searchVector">;

/** The article, only when it belongs to this workspace. */
export async function requireArticle(ctx: any, workspaceId: string, id: string): Promise<ArticleRow> {
  const [row] = await ctx.db
    .select(articleColumns)
    .from(helpArticle)
    .where(and(eq(helpArticle.id, id), eq(helpArticle.workspaceId, workspaceId)))
    .limit(1);
  if (!row) throw new HTTPException(404, { message: "Article not found" });
  return row as ArticleRow;
}
