import { and, eq, ne } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { helpArticle, helpArticleRedirect, helpArticleTranslation } from "@featul/db";
import { toUrlSlug } from "../shared/slug";
import type { ArticleRow } from "./article";
import { HELP_ORIGINAL_LOCALE } from "./locales";

const taken = () => new HTTPException(409, { message: "Another article already uses this address" });

/** Another article in the workspace has these words as its original's address. */
async function usedAsOriginal(db: any, workspaceId: string, articleId: string, slug: string) {
  const [row] = await db
    .select({ id: helpArticle.id })
    .from(helpArticle)
    .where(and(eq(helpArticle.workspaceId, workspaceId), eq(helpArticle.slug, slug), ne(helpArticle.id, articleId)))
    .limit(1);
  return Boolean(row);
}

/** Another article in the workspace has these words as a translation's address, in `locale` or any. */
async function usedByTranslation(db: any, workspaceId: string, articleId: string, slug: string, locale?: string) {
  const [row] = await db
    .select({ id: helpArticle.id })
    .from(helpArticleTranslation)
    .innerJoin(helpArticle, eq(helpArticleTranslation.articleId, helpArticle.id))
    .where(
      and(
        eq(helpArticle.workspaceId, workspaceId),
        eq(helpArticleTranslation.slug, slug),
        ne(helpArticle.id, articleId),
        locale ? eq(helpArticleTranslation.locale, locale) : undefined,
      ),
    )
    .limit(1);
  return Boolean(row);
}

/** Keeps an old published address leading to the article, and frees the new one from older redirects. */
function moveRedirect(db: any, article: ArticleRow, locale: string, from: string | null, to: string | null) {
  const steps = [];
  if (to) {
    steps.push(
      db
        .delete(helpArticleRedirect)
        .where(
          and(
            eq(helpArticleRedirect.workspaceId, article.workspaceId),
            eq(helpArticleRedirect.locale, locale),
            eq(helpArticleRedirect.slug, to),
          ),
        ),
    );
  }
  if (from && article.publishedAt) {
    steps.push(
      db
        .insert(helpArticleRedirect)
        .values({ workspaceId: article.workspaceId, locale, slug: from, articleId: article.id })
        .onConflictDoUpdate({
          target: [helpArticleRedirect.workspaceId, helpArticleRedirect.locale, helpArticleRedirect.slug],
          set: { articleId: article.id, createdAt: new Date() },
        }),
    );
  }
  return steps;
}

/**
 * Sets the words at the end of one language's address. A translation left without its own, or
 * given the original's, reads `null` and follows the original's. Returns what was saved.
 */
export async function setArticleAddress(
  db: any,
  article: ArticleRow,
  locale: string,
  address: string,
): Promise<{ slug: string | null }> {
  const next = toUrlSlug(address);

  if (locale === HELP_ORIGINAL_LOCALE) {
    if (!next) throw new HTTPException(400, { message: "Use letters, numbers or hyphens" });
    if (next === article.slug) return { slug: next };
    // Translations without their own address are found by these words too.
    if (
      (await usedAsOriginal(db, article.workspaceId, article.id, next)) ||
      (await usedByTranslation(db, article.workspaceId, article.id, next))
    ) {
      throw taken();
    }
    await db.batch([
      db.update(helpArticle).set({ slug: next }).where(eq(helpArticle.id, article.id)),
      ...moveRedirect(db, article, locale, article.slug, next),
    ]);
    return { slug: next };
  }

  const [translation] = await db
    .select({ slug: helpArticleTranslation.slug, status: helpArticleTranslation.status })
    .from(helpArticleTranslation)
    .where(and(eq(helpArticleTranslation.articleId, article.id), eq(helpArticleTranslation.locale, locale)))
    .limit(1);
  if (!translation) throw new HTTPException(404, { message: "Translation not found" });

  const own = next && next !== article.slug ? next : null;
  if (own === translation.slug) return { slug: own };
  if (
    own &&
    ((await usedAsOriginal(db, article.workspaceId, article.id, own)) ||
      (await usedByTranslation(db, article.workspaceId, article.id, own, locale)))
  ) {
    throw taken();
  }
  // Without its own words it was reached through the original's, which still work.
  const from = translation.status === "published" ? translation.slug : null;
  await db.batch([
    db
      .update(helpArticleTranslation)
      .set({ slug: own })
      .where(and(eq(helpArticleTranslation.articleId, article.id), eq(helpArticleTranslation.locale, locale))),
    ...moveRedirect(db, article, locale, from, own),
  ]);
  return { slug: own };
}

/**
 * A draft's address follows its title until someone writes their own, which is when it stops
 * matching the title's words (or those words with a number added to tell it apart).
 */
export function followsTitle(article: Pick<ArticleRow, "slug" | "title">) {
  const base = toUrlSlug(article.title) || "article";
  return article.slug === base || new RegExp(`^${base}-\\d+$`).test(article.slug);
}
