import { and, desc, eq, isNotNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { activityLog, board, changelogEntry, helpArticleTranslation } from "@featul/db";
import { ACTIVITY_ACTIONS } from "../activity/actions";
import { linksTo } from "./analytics";
import { extractLinks } from "./links";

type Db = any;

/** A changelog post the article's Next step offers, and whether it links the article already. */
export type HelpChangelogPost = {
  id: string;
  title: string;
  status: "draft" | "published";
  publishedAt: string | null;
  linksIt: boolean;
};

/** Drafts shown, newest edited first. */
const DRAFTS = 4;
/** Published posts that link it, newest first. */
const LINKED = 2;
/** Published posts read to find the ones that link it. */
const PUBLISHED_SCAN = 60;

async function changelogBoardId(db: Db, workspaceId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: board.id })
    .from(board)
    .where(and(eq(board.workspaceId, workspaceId), eq(board.systemType, "changelog")))
    .limit(1);
  return row?.id ?? null;
}

/** The article's own address and its translations', which a link may use. */
async function articleSlugs(db: Db, article: { id: string; slug: string }) {
  const rows: { slug: string }[] = await db
    .select({ slug: helpArticleTranslation.slug })
    .from(helpArticleTranslation)
    .where(and(eq(helpArticleTranslation.articleId, article.id), isNotNull(helpArticleTranslation.slug)));
  return [article.slug, ...rows.map((row) => row.slug)];
}

const linksArticle = (content: unknown, slugs: string[]) => [...extractLinks(content)].some((href) => linksTo(href, slugs));

/** The latest drafts, then the newest published posts that already link the article. */
export async function getHelpChangelogPosts(
  db: Db,
  workspaceId: string,
  article: { id: string; slug: string },
): Promise<HelpChangelogPost[]> {
  const boardId = await changelogBoardId(db, workspaceId);
  if (!boardId) return [];
  const columns = {
    id: changelogEntry.id,
    title: changelogEntry.title,
    content: changelogEntry.content,
    publishedAt: changelogEntry.publishedAt,
  };
  const [slugs, drafts, published] = await Promise.all([
    articleSlugs(db, article),
    db
      .select(columns)
      .from(changelogEntry)
      .where(and(eq(changelogEntry.boardId, boardId), eq(changelogEntry.status, "draft")))
      .orderBy(desc(changelogEntry.updatedAt))
      .limit(DRAFTS) as Promise<{ id: string; title: string; content: unknown; publishedAt: Date | null }[]>,
    db
      .select(columns)
      .from(changelogEntry)
      .where(and(eq(changelogEntry.boardId, boardId), eq(changelogEntry.status, "published")))
      .orderBy(desc(changelogEntry.publishedAt))
      .limit(PUBLISHED_SCAN) as Promise<{ id: string; title: string; content: unknown; publishedAt: Date | null }[]>,
  ]);

  return [
    ...drafts.map((entry) => ({
      id: entry.id,
      title: entry.title,
      status: "draft" as const,
      publishedAt: null,
      linksIt: linksArticle(entry.content, slugs),
    })),
    ...published
      .filter((entry) => linksArticle(entry.content, slugs))
      .slice(0, LINKED)
      .map((entry) => ({
        id: entry.id,
        title: entry.title,
        status: "published" as const,
        publishedAt: entry.publishedAt ? new Date(entry.publishedAt).toISOString() : null,
        linksIt: true,
      })),
  ];
}

type Doc = { type?: string; content?: unknown[] };

/**
 * Adds a paragraph linking the article, named for it, to the end of a changelog draft. The address
 * has to lead to the article; a draft that links it already is left as it is.
 */
export async function linkHelpArticleFromDraft(
  db: Db,
  workspace: { id: string },
  userId: string,
  article: { id: string; slug: string; title: string },
  entryId: string,
  href: string,
) {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    throw new HTTPException(400, { message: "That isn't an address" });
  }
  const slugs = await articleSlugs(db, article);
  if (!["http:", "https:"].includes(url.protocol) || !linksTo(href, slugs)) {
    throw new HTTPException(400, { message: "The link has to lead to this article" });
  }

  const boardId = await changelogBoardId(db, workspace.id);
  const [entry] = boardId
    ? await db
        .select({ id: changelogEntry.id, title: changelogEntry.title, status: changelogEntry.status, content: changelogEntry.content })
        .from(changelogEntry)
        .where(and(eq(changelogEntry.id, entryId), eq(changelogEntry.boardId, boardId)))
        .limit(1)
    : [];
  if (!entry) throw new HTTPException(404, { message: "Changelog post not found" });
  if (entry.status !== "draft") throw new HTTPException(409, { message: "Only a draft can take the link" });
  if (linksArticle(entry.content, slugs)) return { linked: false };

  const doc = (entry.content && typeof entry.content === "object" ? entry.content : { type: "doc" }) as Doc;
  const paragraph = {
    type: "paragraph",
    content: [{ type: "text", text: article.title.trim() || href, marks: [{ type: "link", attrs: { href } }] }],
  };
  const content = { ...doc, type: doc.type ?? "doc", content: [...(Array.isArray(doc.content) ? doc.content : []), paragraph] };

  await db.update(changelogEntry).set({ content }).where(eq(changelogEntry.id, entry.id));
  await db.insert(activityLog).values({
    workspaceId: workspace.id,
    userId,
    action: ACTIVITY_ACTIONS.CHANGELOG_ENTRY_UPDATED,
    actionType: "update",
    entity: "changelog_entry",
    entityId: String(entry.id),
    title: entry.title,
    metadata: { status: entry.status, linkedHelpArticle: article.id },
  });
  return { linked: true };
}
