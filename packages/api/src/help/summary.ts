import { asc, eq } from "drizzle-orm";
import { helpArticle, helpArticleAuthor, helpArticleTranslation, user } from "@featul/db";

/** Authors and translation states for the dashboard's table. */
export async function getHelpWritingSummary(db: any, workspaceId: string) {
  const [authors, languages] = await Promise.all([
    db
      .select({
        articleId: helpArticleAuthor.articleId,
        id: helpArticleAuthor.userId,
        name: user.name,
        image: user.image,
      })
      .from(helpArticleAuthor)
      .innerJoin(helpArticle, eq(helpArticleAuthor.articleId, helpArticle.id))
      .leftJoin(user, eq(helpArticleAuthor.userId, user.id))
      .where(eq(helpArticle.workspaceId, workspaceId))
      .orderBy(asc(helpArticleAuthor.position)),
    db
      .select({
        articleId: helpArticleTranslation.articleId,
        locale: helpArticleTranslation.locale,
        status: helpArticleTranslation.status,
        outdated: helpArticleTranslation.outdated,
        slug: helpArticleTranslation.slug,
      })
      .from(helpArticleTranslation)
      .innerJoin(helpArticle, eq(helpArticleTranslation.articleId, helpArticle.id))
      .where(eq(helpArticle.workspaceId, workspaceId)),
  ]);
  return { authors, languages };
}
