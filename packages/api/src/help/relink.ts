import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { helpArticle, helpArticleTranslation } from "@featul/db";
import { articleColumns, type ArticleRow } from "./article";
import { ensureBaseline, recordVersion } from "./history";
import { HELP_ORIGINAL_LOCALE } from "./locales";

type Mark = { type?: string; attrs?: Record<string, unknown> };
type Node = { marks?: Mark[]; content?: unknown[]; [key: string]: unknown };

/** The document with every link to `from` sent to `to` instead, and how many were changed. */
export function relinkContent(node: unknown, from: string, to: string): { content: unknown; count: number } {
  if (!node || typeof node !== "object") return { content: node, count: 0 };
  const source = node as Node;
  let count = 0;
  const next: Node = { ...source };
  if (source.marks) {
    next.marks = source.marks.map((mark) => {
      if (mark.type !== "link" || String(mark.attrs?.href ?? "").trim() !== from) return mark;
      count++;
      return { ...mark, attrs: { ...mark.attrs, href: to } };
    });
  }
  if (source.content) {
    next.content = source.content.map((child) => {
      const result = relinkContent(child, from, to);
      count += result.count;
      return result.content;
    });
  }
  return { content: count ? next : node, count };
}

/** Script and data addresses run in the reader's browser, so a link may never become one. */
const UNSAFE = /^\s*(javascript|data|vbscript):/i;

/**
 * Sends one address in an article somewhere else: in the original and in every translation that
 * uses it, each saved as an edit in its own history.
 */
export async function repointHelpLink(
  db: any,
  { article, userId, from, to }: { article: ArticleRow; userId: string; from: string; to: string },
) {
  if (UNSAFE.test(to)) throw new HTTPException(400, { message: "That address can't be used in a link" });
  const original = relinkContent(article.content, from, to);
  const translations = (await db
    .select()
    .from(helpArticleTranslation)
    .where(eq(helpArticleTranslation.articleId, article.id))) as (typeof helpArticleTranslation.$inferSelect)[];
  const changed = translations.flatMap((row) => {
    const result = relinkContent(row.content, from, to);
    return result.count ? [{ row, content: result.content as Record<string, unknown> }] : [];
  });
  if (!original.count && !changed.length) {
    throw new HTTPException(409, { message: "That link isn't in the article anymore" });
  }

  if (original.count) {
    const target = { articleId: article.id, locale: HELP_ORIGINAL_LOCALE };
    await ensureBaseline(db, target, {
      title: article.title,
      summary: article.summary,
      content: article.content,
      editorId: article.authorId,
      createdAt: article.createdAt,
    });
    const [saved] = await db
      .update(helpArticle)
      .set({ content: original.content as Record<string, unknown> })
      .where(eq(helpArticle.id, article.id))
      .returning(articleColumns);
    await recordVersion(db, target, { ...saved, kind: "edited", editorId: userId });
  }

  for (const { row, content } of changed) {
    const target = { articleId: article.id, locale: row.locale };
    await ensureBaseline(db, target, { ...row, editorId: null });
    await db
      .update(helpArticleTranslation)
      .set({ content, updatedAt: new Date() })
      .where(and(eq(helpArticleTranslation.articleId, article.id), eq(helpArticleTranslation.locale, row.locale)));
    await recordVersion(db, target, { title: row.title, summary: row.summary, content, kind: "edited", editorId: userId });
  }

  return { links: original.count, translations: changed.length };
}
