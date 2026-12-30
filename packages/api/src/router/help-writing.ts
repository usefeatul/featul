import { and, desc, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import {
  helpArticle,
  helpArticleAuthor,
  helpArticleTranslation,
  helpArticleVersion,
  user,
  workspaceMember,
} from "@featul/db";
import { privateProcedure } from "../jstack";
import { getWorkspaceAccessPlan, requireBoardManagerBySlug } from "../shared/access";
import {
  helpArticleAddressSchema,
  helpAuthorsSchema,
  helpTranslationCreateSchema,
  helpTranslationSchema,
  helpTranslationUpdateSchema,
  helpVersionSchema,
  helpVersionsSchema,
} from "../validators/help";
import { setArticleAddress } from "../help/address";
import { articleColumns, requireArticle, type ArticleRow } from "../help/article";
import { diffStats, diffVersions } from "../help/diff";
import { ensureBaseline, recordVersion, sameText } from "../help/history";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "../help/locales";
import { draftTranslation } from "../help/translate";

type Translation = typeof helpArticleTranslation.$inferSelect;

const atTranslation = (articleId: string, locale: string) =>
  and(eq(helpArticleTranslation.articleId, articleId), eq(helpArticleTranslation.locale, locale));

async function findTranslation(ctx: any, articleId: string, locale: string): Promise<Translation | null> {
  const [row] = await ctx.db.select().from(helpArticleTranslation).where(atTranslation(articleId, locale)).limit(1);
  return (row as Translation | undefined) ?? null;
}

async function requireTranslation(ctx: any, articleId: string, locale: string) {
  const row = await findTranslation(ctx, articleId, locale);
  if (!row) throw new HTTPException(404, { message: "Translation not found" });
  return row;
}

function hasText(node: any): boolean {
  if (!node || typeof node !== "object") return false;
  if (node.type === "text") return Boolean(node.text?.trim());
  if (node.type && !["doc", "paragraph", "heading", "hardBreak"].includes(node.type) && !node.content) return true;
  return Array.isArray(node.content) && node.content.some(hasText);
}

/** What history holds for an article before it is about to change. */
export function originalSnapshot(article: ArticleRow) {
  return {
    title: article.title,
    summary: article.summary,
    content: article.content,
    editorId: article.authorId,
    createdAt: article.createdAt,
  };
}

/** The original's words moved on, so every translation of it needs another look. */
export async function markTranslationsOutdated(db: any, articleId: string) {
  await db.update(helpArticleTranslation).set({ outdated: true }).where(eq(helpArticleTranslation.articleId, articleId));
}

async function loadVersions(ctx: any, articleId: string, locale: string) {
  return ctx.db
    .select({
      id: helpArticleVersion.id,
      locale: helpArticleVersion.locale,
      kind: helpArticleVersion.kind,
      title: helpArticleVersion.title,
      summary: helpArticleVersion.summary,
      content: helpArticleVersion.content,
      createdAt: helpArticleVersion.createdAt,
      updatedAt: helpArticleVersion.updatedAt,
      restoredFrom: helpArticleVersion.restoredFrom,
      editorId: helpArticleVersion.editorId,
      editorName: user.name,
      editorImage: user.image,
    })
    .from(helpArticleVersion)
    .leftJoin(user, eq(helpArticleVersion.editorId, user.id))
    .where(and(eq(helpArticleVersion.articleId, articleId), eq(helpArticleVersion.locale, locale)))
    .orderBy(desc(helpArticleVersion.createdAt));
}

/** Members who can be credited: active ones, plus whoever already is. */
async function assertAuthors(ctx: any, workspace: { id: string; ownerId: string }, article: ArticleRow, userIds: string[]) {
  const [members, current] = await Promise.all([
    ctx.db
      .select({ userId: workspaceMember.userId })
      .from(workspaceMember)
      .where(
        and(
          eq(workspaceMember.workspaceId, workspace.id),
          eq(workspaceMember.isActive, true),
          inArray(workspaceMember.userId, userIds),
        ),
      ),
    ctx.db
      .select({ userId: helpArticleAuthor.userId })
      .from(helpArticleAuthor)
      .where(eq(helpArticleAuthor.articleId, article.id)),
  ]);
  const allowed = new Set<string>([
    workspace.ownerId,
    article.authorId,
    ...members.map((row: { userId: string }) => row.userId),
    ...current.map((row: { userId: string }) => row.userId),
  ]);
  if (userIds.some((id) => !allowed.has(id))) {
    throw new HTTPException(400, { message: "Authors must be members of the workspace" });
  }
}

/** Authors, translations and history: everything about writing an article beyond its first text. */
export const helpWritingProcedures = {
  authorsSet: privateProcedure.input(helpAuthorsSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    const article = await requireArticle(ctx, ws.id, input.articleId);
    const userIds = [...new Set(input.userIds)];
    await assertAuthors(ctx, ws, article, userIds);
    // One batch, so a failure can't leave the article without its authors.
    await ctx.db.batch([
      ctx.db.delete(helpArticleAuthor).where(eq(helpArticleAuthor.articleId, article.id)),
      ctx.db.insert(helpArticleAuthor).values(userIds.map((userId, position) => ({ articleId: article.id, userId, position }))),
    ]);
    return c.superjson({ ok: true, userIds });
  }),

  translationGet: privateProcedure.input(helpTranslationSchema).get(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    await requireArticle(ctx, ws.id, input.articleId);
    return c.superjson({ translation: await requireTranslation(ctx, input.articleId, input.locale) });
  }),

  translationCreate: privateProcedure.input(helpTranslationCreateSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    const article = await requireArticle(ctx, ws.id, input.articleId);
    const existing = await findTranslation(ctx, article.id, input.locale);
    if (existing) return c.superjson({ translation: existing });

    const text =
      input.from === "ai"
        ? await draftTranslation(
            ws.id,
            await getWorkspaceAccessPlan(ws.id),
            article,
            helpLocale(input.locale).english,
            c.req.raw.signal,
          )
        : { title: "", summary: null, content: { type: "doc", content: [] } };
    const [created] = await ctx.db
      .insert(helpArticleTranslation)
      .values({ articleId: article.id, locale: input.locale, ...text })
      .onConflictDoNothing()
      .returning();
    const translation = created ?? (await requireTranslation(ctx, article.id, input.locale));
    if (created && input.from === "ai") {
      await recordVersion(
        ctx.db,
        { articleId: article.id, locale: input.locale },
        { ...text, kind: "created", editorId: ctx.session.user.id },
      );
    }
    return c.superjson({ translation });
  }),

  translationUpdate: privateProcedure.input(helpTranslationUpdateSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    await requireArticle(ctx, ws.id, input.articleId);
    const existing = await requireTranslation(ctx, input.articleId, input.locale);
    const next = {
      title: input.title ?? existing.title,
      summary: input.summary !== undefined ? input.summary || null : existing.summary,
      content: (input.content as Record<string, unknown> | undefined) ?? existing.content,
    };
    const textChanged = !sameText(existing, next);
    const status = input.status ?? existing.status;
    const publishing = status === "published" && existing.status !== "published";

    if (status === "published" && (!next.title.trim() || !hasText(next.content))) {
      throw new HTTPException(400, { message: "A published translation needs a title and some text" });
    }

    const [translation] = await ctx.db
      .update(helpArticleTranslation)
      .set({
        ...next,
        status,
        // Publishing says it has been read against the original.
        ...(publishing || input.upToDate ? { outdated: false } : {}),
        // Ticking it off isn't writing, so "Edited" stays.
        updatedAt: textChanged || status !== existing.status ? new Date() : existing.updatedAt,
      })
      .where(atTranslation(input.articleId, input.locale))
      .returning();

    // An untouched blank draft has nothing worth keeping.
    if ((textChanged && (next.title.trim() || hasText(next.content))) || publishing) {
      await recordVersion(
        ctx.db,
        { articleId: input.articleId, locale: input.locale },
        { ...next, kind: publishing ? "published" : "edited", editorId: ctx.session.user.id },
      );
    }
    return c.superjson({ translation });
  }),

  articleAddress: privateProcedure.input(helpArticleAddressSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    const article = await requireArticle(ctx, ws.id, input.articleId);
    return c.superjson(await setArticleAddress(ctx.db, article, input.locale, input.address));
  }),

  translationDelete: privateProcedure.input(helpTranslationSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    await requireArticle(ctx, ws.id, input.articleId);
    await ctx.db.batch([
      ctx.db.delete(helpArticleTranslation).where(atTranslation(input.articleId, input.locale)),
      ctx.db
        .delete(helpArticleVersion)
        .where(and(eq(helpArticleVersion.articleId, input.articleId), eq(helpArticleVersion.locale, input.locale))),
    ]);
    return c.superjson({ ok: true });
  }),

  versions: privateProcedure.input(helpVersionsSchema).get(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    const article = await requireArticle(ctx, ws.id, input.articleId);
    // An article from before history still shows where it started.
    if (input.locale === HELP_ORIGINAL_LOCALE) {
      await ensureBaseline(ctx.db, { articleId: article.id, locale: input.locale }, originalSnapshot(article));
    }
    const rows = await loadVersions(ctx, article.id, input.locale);
    const versions = rows.map(({ content, summary, ...row }: any, index: number) => {
      const older = rows[index + 1] ?? null;
      const stats = older ? diffStats(diffVersions(older, { title: row.title, summary, content })) : { added: 0, removed: 0 };
      return { ...row, ...stats };
    });
    return c.superjson({ versions });
  }),

  version: privateProcedure.input(helpVersionSchema).get(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    await requireArticle(ctx, ws.id, input.articleId);
    const [found] = await ctx.db
      .select({ locale: helpArticleVersion.locale })
      .from(helpArticleVersion)
      .where(and(eq(helpArticleVersion.id, input.versionId), eq(helpArticleVersion.articleId, input.articleId)))
      .limit(1);
    if (!found) throw new HTTPException(404, { message: "Version not found" });
    const rows = await loadVersions(ctx, input.articleId, found.locale);
    const index = rows.findIndex((row: { id: string }) => row.id === input.versionId);
    return c.superjson({ version: rows[index], previous: rows[index + 1] ?? null });
  }),

  versionRestore: privateProcedure.input(helpVersionSchema).post(async ({ ctx, input, c }) => {
    const ws = await requireBoardManagerBySlug(ctx, input.slug);
    const article = await requireArticle(ctx, ws.id, input.articleId);
    const [version] = await ctx.db
      .select()
      .from(helpArticleVersion)
      .where(and(eq(helpArticleVersion.id, input.versionId), eq(helpArticleVersion.articleId, article.id)))
      .limit(1);
    if (!version) throw new HTTPException(404, { message: "Version not found" });

    const target = { articleId: article.id, locale: version.locale as string };
    const text = { title: version.title as string, summary: version.summary as string | null, content: version.content };
    const restored = { ...text, kind: "restored" as const, editorId: ctx.session.user.id, restoredFrom: version.updatedAt };

    if (version.locale === HELP_ORIGINAL_LOCALE) {
      if (sameText(article, text)) return c.superjson({ article });
      // The address stays, so links to the article keep working.
      const [updated] = await ctx.db
        .update(helpArticle)
        .set(text)
        .where(eq(helpArticle.id, article.id))
        .returning(articleColumns);
      await recordVersion(ctx.db, target, restored);
      await markTranslationsOutdated(ctx.db, article.id);
      return c.superjson({ article: updated });
    }

    const existing = await requireTranslation(ctx, article.id, version.locale);
    // A live translation can't be emptied by going back to a blank draft.
    if (existing.status === "published" && (!text.title.trim() || !hasText(text.content))) {
      throw new HTTPException(400, { message: "Unpublish the translation before restoring an empty version" });
    }
    const [translation] = await ctx.db
      .update(helpArticleTranslation)
      .set({ ...text, updatedAt: new Date() })
      .where(atTranslation(article.id, version.locale))
      .returning();
    await recordVersion(ctx.db, target, restored);
    return c.superjson({ translation });
  }),
};
