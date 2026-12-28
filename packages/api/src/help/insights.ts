import { and, desc, eq, gt, gte, sql } from "drizzle-orm";
import {
  board,
  changelogEntry,
  helpArticle,
  helpSearchDaily,
  post,
  workspace,
} from "@featul/db";
import { createTitleIndex } from "./import/dedupe";
import { utcDay } from "./stats";

type Db = any;

const SUGGESTION_DAYS = 180;
const GAP_DAYS = 90;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

export type HelpSuggestion = {
  id: string;
  title: string;
  source: "changelog" | "request";
  votes: number;
};

/** Shipped work that no article covers yet: changelog entries first, then completed requests. */
export async function getHelpSuggestions(
  db: Db,
  workspaceId: string,
): Promise<HelpSuggestion[]> {
  const [[ws], articles, entries, requests] = await Promise.all([
    db.select({ name: workspace.name }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1),
    db.select({ title: helpArticle.title }).from(helpArticle).where(eq(helpArticle.workspaceId, workspaceId)),
    db
      .select({ id: changelogEntry.id, title: changelogEntry.title })
      .from(changelogEntry)
      .innerJoin(board, eq(changelogEntry.boardId, board.id))
      .where(
        and(
          eq(board.workspaceId, workspaceId),
          eq(changelogEntry.status, "published"),
          gte(changelogEntry.publishedAt, daysAgo(SUGGESTION_DAYS)),
        ),
      )
      .orderBy(desc(changelogEntry.publishedAt))
      .limit(30),
    db
      .select({ id: post.id, title: post.title, votes: post.upvotes })
      .from(post)
      .innerJoin(board, eq(post.boardId, board.id))
      .where(
        and(
          eq(board.workspaceId, workspaceId),
          eq(board.isSystem, false),
          eq(post.status, "published"),
          eq(post.roadmapStatus, "completed"),
          eq(post.isPrivate, false),
        ),
      )
      .orderBy(desc(post.upvotes))
      .limit(30),
  ]);

  const covered = createTitleIndex(
    articles.map((a: { title: string }) => a.title),
    ws?.name,
  );
  const candidates: HelpSuggestion[] = [
    ...entries.map((e: { id: string; title: string }) => ({ ...e, source: "changelog" as const, votes: 0 })),
    ...requests.map((r: { id: string; title: string; votes: number | null }) => ({
      ...r,
      source: "request" as const,
      votes: Number(r.votes ?? 0),
    })),
  ];
  return candidates.filter((item) => {
    if (covered.has(item.title)) return false;
    covered.add(item.title);
    return true;
  });
}

export type HelpReaderFeedback = {
  id: string;
  title: string;
  helpful: number;
  notHelpful: number;
  views: number;
};

/** Articles readers have voted on, least helpful first. */
export async function getHelpReaderFeedback(
  db: Db,
  workspaceId: string,
): Promise<HelpReaderFeedback[]> {
  return db
    .select({
      id: helpArticle.id,
      title: helpArticle.title,
      helpful: helpArticle.helpfulCount,
      notHelpful: helpArticle.notHelpfulCount,
      views: helpArticle.viewCount,
    })
    .from(helpArticle)
    .where(
      and(
        eq(helpArticle.workspaceId, workspaceId),
        gt(sql`${helpArticle.helpfulCount} + ${helpArticle.notHelpfulCount}`, 0),
      ),
    )
    .orderBy(
      sql`${helpArticle.notHelpfulCount}::float / (${helpArticle.helpfulCount} + ${helpArticle.notHelpfulCount}) desc`,
      desc(helpArticle.notHelpfulCount),
    )
    .limit(100);
}

export type HelpSearchGap = { query: string; count: number; lastDay: string };

/** Searches whose most recent run still found nothing. */
export async function getHelpSearchGaps(
  db: Db,
  workspaceId: string,
): Promise<HelpSearchGap[]> {
  const rows = await db
    .select({
      query: helpSearchDaily.query,
      count: sql<number>`sum(${helpSearchDaily.count})::int`,
      lastDay: sql<string>`max(${helpSearchDaily.day})::text`,
    })
    .from(helpSearchDaily)
    .where(
      and(
        eq(helpSearchDaily.workspaceId, workspaceId),
        gte(helpSearchDaily.day, utcDay(daysAgo(GAP_DAYS))),
      ),
    )
    .groupBy(helpSearchDaily.query)
    .having(sql`(array_agg(${helpSearchDaily.results} order by ${helpSearchDaily.day} desc))[1] = 0`)
    .orderBy(sql`sum(${helpSearchDaily.count}) desc`)
    .limit(100);
  return rows.map((row: HelpSearchGap) => ({ ...row, count: Number(row.count) }));
}
