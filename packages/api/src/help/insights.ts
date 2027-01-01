import { and, desc, eq, gt, gte, ilike, inArray, or, sql } from "drizzle-orm";
import {
  activityLog,
  board,
  changelogEntry,
  helpArticle,
  helpArticleDaily,
  helpCollection,
  helpSearchDaily,
  helpSearchGap,
  post,
  user,
  workspace,
} from "@featul/db";
import type { HelpSearchGapReason, HelpSearchGapStatus } from "@featul/db/schema";
import { createTitleIndex } from "./import/dedupe";
import { helpQueryTerms } from "./rank";
import { utcDay } from "./stats";

type Db = any;

const SUGGESTION_DAYS = 180;
const GAP_DAYS = 90;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const EXCERPT = 240;

/** The words in a Tiptap node, without any formatting. */
function nodeText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const { text, content } = node as { text?: unknown; content?: unknown[] };
  if (typeof text === "string") return text;
  return (content ?? []).map(nodeText).join("");
}

/** The opening words of a document or a plain or markdown description. */
export function excerptOf(value: unknown) {
  const text =
    typeof value === "string"
      ? value.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#*_`>]/g, "")
      : ((value as { content?: unknown[] } | null)?.content ?? []).map(nodeText).filter(Boolean).join(" ");
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return null;
  return flat.length > EXCERPT ? `${flat.slice(0, EXCERPT).replace(/\s+\S*$/, "")}…` : flat;
}

export type HelpSuggestionRequest = {
  id: string;
  title: string;
  slug: string;
  status: string | null;
  votes: number;
};

export type HelpSuggestion = {
  id: string;
  title: string;
  slug: string;
  source: "changelog" | "request";
  /** For a changelog entry, the votes of the requests it shipped. */
  votes: number;
  /** When it was published or completed; unknown for requests completed without a record. */
  shippedAt: string | null;
  excerpt: string | null;
  requests: HelpSuggestionRequest[];
};

/** When each request was last moved to completed. */
async function completedDates(db: Db, workspaceId: string, postIds: string[]) {
  if (postIds.length === 0) return new Map<string, string>();
  const rows: { id: string; at: Date }[] = await db
    .select({ id: activityLog.entityId, at: activityLog.createdAt })
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.entity, "post"),
        inArray(activityLog.entityId, postIds),
        sql`${activityLog.metadata}->>'toStatus' = 'completed'`,
        sql`${activityLog.metadata}->>'fromStatus' is distinct from 'completed'`,
      ),
    )
    .orderBy(desc(activityLog.createdAt));
  const dates = new Map<string, string>();
  for (const row of rows) {
    if (!dates.has(row.id)) dates.set(row.id, new Date(row.at).toISOString());
  }
  return dates;
}

/** Shipped work that no article covers yet: changelog entries first, then completed requests. */
export async function getHelpSuggestions(
  db: Db,
  workspaceId: string,
): Promise<HelpSuggestion[]> {
  const [[ws], articles, entries, requests] = await Promise.all([
    db.select({ name: workspace.name }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1),
    db.select({ title: helpArticle.title }).from(helpArticle).where(eq(helpArticle.workspaceId, workspaceId)),
    db
      .select({
        id: changelogEntry.id,
        title: changelogEntry.title,
        slug: changelogEntry.slug,
        summary: changelogEntry.summary,
        content: changelogEntry.content,
        publishedAt: changelogEntry.publishedAt,
        relatedPostIds: changelogEntry.relatedPostIds,
      })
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
      .select({
        id: post.id,
        title: post.title,
        slug: post.slug,
        status: post.roadmapStatus,
        votes: post.upvotes,
        content: post.content,
      })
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
  const uncovered = (item: { title: string }) => {
    if (covered.has(item.title)) return false;
    covered.add(item.title);
    return true;
  };
  const shipped = entries.filter(uncovered);
  const completed = requests.filter(uncovered);

  const linkedIds: string[] = [...new Set<string>(shipped.flatMap((e: any) => e.relatedPostIds ?? []))];
  const [linked, dates] = await Promise.all([
    linkedIds.length
      ? db
          .select({
            id: post.id,
            title: post.title,
            slug: post.slug,
            status: post.roadmapStatus,
            votes: post.upvotes,
          })
          .from(post)
          .innerJoin(board, eq(post.boardId, board.id))
          .where(and(eq(board.workspaceId, workspaceId), inArray(post.id, linkedIds)))
      : Promise.resolve([]),
    completedDates(db, workspaceId, completed.map((r: { id: string }) => r.id)),
  ]);
  const byId = new Map<string, HelpSuggestionRequest>(
    linked.map((r: any) => [r.id, { ...r, votes: Number(r.votes ?? 0) }]),
  );

  return [
    ...shipped.map((entry: any): HelpSuggestion => {
      const behind = (entry.relatedPostIds ?? [])
        .flatMap((id: string) => byId.get(id) ?? [])
        .sort((a: HelpSuggestionRequest, b: HelpSuggestionRequest) => b.votes - a.votes);
      return {
        id: entry.id,
        title: entry.title,
        slug: entry.slug,
        source: "changelog",
        votes: behind.reduce((sum: number, r: HelpSuggestionRequest) => sum + r.votes, 0),
        shippedAt: entry.publishedAt ? new Date(entry.publishedAt).toISOString() : null,
        excerpt: excerptOf(entry.summary) ?? excerptOf(entry.content),
        requests: behind,
      };
    }),
    ...completed.map(({ content, ...r }: any): HelpSuggestion => {
      const votes = Number(r.votes ?? 0);
      return {
        id: r.id,
        title: r.title,
        slug: r.slug,
        source: "request",
        votes,
        shippedAt: dates.get(r.id) ?? null,
        excerpt: excerptOf(content),
        requests: [{ id: r.id, title: r.title, slug: r.slug, status: r.status, votes }],
      };
    }),
  ];
}

export type HelpReaderFeedback = {
  id: string;
  title: string;
  helpful: number;
  notHelpful: number;
  views: number;
  lastEditedAt: string;
  slug: string;
  status: string;
};

/** Articles readers have voted on, least helpful first. */
export async function getHelpReaderFeedback(
  db: Db,
  workspaceId: string,
): Promise<HelpReaderFeedback[]> {
  const rows = await db
    .select({
      id: helpArticle.id,
      title: helpArticle.title,
      helpful: helpArticle.helpfulCount,
      notHelpful: helpArticle.notHelpfulCount,
      views: helpArticle.viewCount,
      lastEditedAt: helpArticle.updatedAt,
      slug: helpArticle.slug,
      status: helpArticle.status,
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
  return rows.map((row: any) => ({ ...row, lastEditedAt: new Date(row.lastEditedAt).toISOString() }));
}

const FEEDBACK_WEEKS = 12;

export type HelpVoteWeek = { start: string; helpful: number; notHelpful: number };
export type HelpArticleSection = { heading: string | null; text: string };

export type HelpFeedbackDetail = {
  /** Oldest first; null when the plan has no trends. */
  weeks: HelpVoteWeek[] | null;
  /** Votes either side of the day the article was last edited. */
  edit: { before: { helpful: number; total: number }; since: { helpful: number; total: number } } | null;
  sections: HelpArticleSection[];
};

/** The article's text, split where its headings are. */
function sectionsOf(content: unknown): HelpArticleSection[] {
  const sections: HelpArticleSection[] = [];
  let current: { heading: string | null; lines: string[] } = { heading: null, lines: [] };
  const close = () => {
    const text = current.lines.join("\n").trim();
    if (current.heading || text) sections.push({ heading: current.heading, text });
  };
  for (const node of (content as { content?: { type?: string }[] } | null)?.content ?? []) {
    if (node.type === "heading") {
      close();
      current = { heading: nodeText(node).trim() || null, lines: [] };
    } else {
      const text = nodeText(node).trim();
      if (text) current.lines.push(text);
    }
  }
  close();
  return sections.slice(0, 20);
}

/** What the feedback peek shows beyond the row: the votes over time and the text they're about. */
export async function getHelpFeedbackDetail(
  db: Db,
  workspaceId: string,
  articleId: string,
  trends: boolean,
): Promise<HelpFeedbackDetail | null> {
  const [article] = await db
    .select({ content: helpArticle.content, updatedAt: helpArticle.updatedAt })
    .from(helpArticle)
    .where(and(eq(helpArticle.id, articleId), eq(helpArticle.workspaceId, workspaceId)))
    .limit(1);
  if (!article) return null;
  const sections = sectionsOf(article.content);
  if (!trends) return { weeks: null, edit: null, sections };

  const first = utcDay(daysAgo(FEEDBACK_WEEKS * 7 - 1));
  const rows: { day: string; helpful: number; notHelpful: number }[] = await db
    .select({ day: helpArticleDaily.day, helpful: helpArticleDaily.helpful, notHelpful: helpArticleDaily.notHelpful })
    .from(helpArticleDaily)
    .where(and(eq(helpArticleDaily.articleId, articleId), gte(helpArticleDaily.day, first)));

  const weeks: HelpVoteWeek[] = Array.from({ length: FEEDBACK_WEEKS }, (_, index) => ({
    start: utcDay(daysAgo((FEEDBACK_WEEKS - index) * 7 - 1)),
    helpful: 0,
    notHelpful: 0,
  }));
  const editDay = utcDay(new Date(article.updatedAt));
  const edit = { before: { helpful: 0, total: 0 }, since: { helpful: 0, total: 0 } };
  for (const row of rows) {
    const day = String(row.day).slice(0, 10);
    const week = [...weeks].reverse().find((w) => w.start <= day);
    if (week) {
      week.helpful += row.helpful;
      week.notHelpful += row.notHelpful;
    }
    const side = day < editDay ? edit.before : edit.since;
    side.helpful += row.helpful;
    side.total += row.helpful + row.notHelpful;
  }
  return { weeks, edit: editDay >= first ? edit : null, sections };
}

export type HelpSearchDay = { day: string; search: number; ai: number };

/** A request whose title shares the gap's words. */
export type HelpSearchGapRequest = {
  id: string;
  title: string;
  slug: string;
  /** Its roadmap status, such as planned or review. */
  status: string | null;
  votes: number;
};

/** What the team decided about a gap, once it's no longer open. */
export type HelpSearchGapDecision = {
  /** The article the search is pointed to, while answered. */
  article: { id: string; title: string; slug: string; status: string; collectionName: string | null } | null;
  reason: HelpSearchGapReason | null;
  by: { name: string | null; image: string | null } | null;
  at: string;
};

export type HelpSearchGap = {
  query: string;
  status: HelpSearchGapStatus;
  decision: HelpSearchGapDecision | null;
  count: number;
  lastDay: string;
  /** Newest first. */
  days: HelpSearchDay[];
  /** Requests that mention it, closest and most voted first. */
  requests: HelpSearchGapRequest[];
  /** Other gaps that share a word with it, most searched first. */
  similar: { query: string; count: number }[];
};

/** A search gap without its words, for plans that don't include search gaps. */
export type HelpSearchGapCount = { count: number; lastDay: string };

export type HelpSearchGapsPayload = {
  allowed: boolean;
  items: HelpSearchGap[];
  /** Without search gaps: how many searches found nothing, and the busiest gaps with the words left out. */
  hidden?: { total: number; rows: HelpSearchGapCount[] };
};

/** How many hidden gaps the locked page lists. */
const HIDDEN_ROWS = 8;

/** The search gaps page: every gap, or only their counts where the plan doesn't include them. */
export async function getHelpSearchGapsPayload(
  db: Db,
  workspaceId: string,
  allowed: boolean,
): Promise<HelpSearchGapsPayload> {
  const gaps = await getHelpSearchGaps(db, workspaceId);
  if (allowed) return { allowed, items: await withRelated(db, workspaceId, gaps) };
  const open = gaps.filter((gap) => gap.status === "open");
  return {
    allowed,
    items: [],
    hidden: {
      total: open.reduce((sum, gap) => sum + gap.count, 0),
      rows: open.slice(0, HIDDEN_ROWS).map(({ count, lastDay }) => ({ count, lastDay })),
    },
  };
}

const GAP_REQUESTS = 3;
const GAP_SIMILAR = 5;
/** Candidate requests read at once; enough for every gap's few. */
const REQUEST_POOL = 300;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (match) => `\\${match}`);

/** Words a request needs in its title to count as about a gap: all of a short one's, two of a longer one's. */
const enoughTerms = (terms: string[]) => Math.min(terms.length, 2);

/** Adds what each gap relates to: the requests that mention it and the gaps that share its words. */
async function withRelated(db: Db, workspaceId: string, gaps: Omit<HelpSearchGap, "requests" | "similar">[]): Promise<HelpSearchGap[]> {
  const terms = new Map(gaps.map((gap) => [gap.query, helpQueryTerms(gap.query)]));
  const every = [...new Set([...terms.values()].flat())];
  const pool: (HelpSearchGapRequest & { words: Set<string> })[] =
    every.length === 0
      ? []
      : (
          await db
            .select({ id: post.id, title: post.title, slug: post.slug, status: post.roadmapStatus, votes: post.upvotes })
            .from(post)
            .innerJoin(board, eq(post.boardId, board.id))
            .where(
              and(
                eq(board.workspaceId, workspaceId),
                eq(board.isSystem, false),
                eq(post.status, "published"),
                or(...every.map((term) => ilike(post.title, `%${escapeLike(term)}%`))),
              ),
            )
            .orderBy(desc(post.upvotes))
            .limit(REQUEST_POOL)
        ).map((row: { id: string; title: string; slug: string; status: string | null; votes: number | null }) => ({
          ...row,
          votes: Number(row.votes ?? 0),
          words: new Set(helpQueryTerms(row.title, 40)),
        }));

  return gaps.map((gap) => {
    const own = terms.get(gap.query) ?? [];
    const requests = own.length
      ? pool
          .map((request) => ({ request, shared: own.filter((term) => request.words.has(term)).length }))
          .filter(({ shared }) => shared >= enoughTerms(own))
          .sort((a, b) => b.shared - a.shared || b.request.votes - a.request.votes)
          .slice(0, GAP_REQUESTS)
          .map(({ request: { words: _words, ...request } }) => request)
      : [];
    const similar = own.length
      ? gaps
          .filter((other) => other.query !== gap.query && other.status === "open" && (terms.get(other.query) ?? []).some((term) => own.includes(term)))
          .slice(0, GAP_SIMILAR)
          .map(({ query, count }) => ({ query, count }))
      : [];
    return { ...gap, requests, similar };
  });
}

/**
 * Each decided gap of the workspace by its query. An answered gap whose article was deleted is open
 * again, so it's left out.
 */
async function gapDecisions(db: Db, workspaceId: string) {
  const rows: {
    query: string;
    status: HelpSearchGapStatus;
    reason: HelpSearchGapReason | null;
    at: Date;
    byName: string | null;
    byImage: string | null;
    byId: string | null;
    articleId: string | null;
    articleTitle: string | null;
    articleSlug: string | null;
    articleStatus: string | null;
    collectionName: string | null;
  }[] = await db
    .select({
      query: helpSearchGap.query,
      status: helpSearchGap.status,
      reason: helpSearchGap.reason,
      at: helpSearchGap.updatedAt,
      byId: user.id,
      byName: user.name,
      byImage: user.image,
      articleId: helpArticle.id,
      articleTitle: helpArticle.title,
      articleSlug: helpArticle.slug,
      articleStatus: helpArticle.status,
      collectionName: helpCollection.name,
    })
    .from(helpSearchGap)
    .leftJoin(helpArticle, eq(helpSearchGap.articleId, helpArticle.id))
    .leftJoin(helpCollection, eq(helpArticle.collectionId, helpCollection.id))
    .leftJoin(user, eq(helpSearchGap.updatedBy, user.id))
    .where(eq(helpSearchGap.workspaceId, workspaceId));
  const decisions = new Map<string, { status: HelpSearchGapStatus; decision: HelpSearchGapDecision }>();
  for (const row of rows) {
    if (row.status === "open" || (row.status === "answered" && !row.articleId)) continue;
    decisions.set(row.query, {
      status: row.status,
      decision: {
        article: row.articleId
          ? {
              id: row.articleId,
              title: row.articleTitle ?? "",
              slug: row.articleSlug ?? "",
              status: row.articleStatus ?? "draft",
              collectionName: row.collectionName,
            }
          : null,
        reason: row.status === "dismissed" ? row.reason : null,
        by: row.byId ? { name: row.byName, image: row.byImage } : null,
        at: new Date(row.at).toISOString(),
      },
    });
  }
  return decisions;
}

/** Searches whose most recent run still found nothing, and every search the team has decided on. */
export async function getHelpSearchGaps(
  db: Db,
  workspaceId: string,
): Promise<Omit<HelpSearchGap, "requests" | "similar">[]> {
  const since = utcDay(daysAgo(GAP_DAYS));
  const decisions = await gapDecisions(db, workspaceId);
  const decided = [...decisions.keys()];
  const rows: Omit<HelpSearchGap, "days" | "status" | "decision">[] = await db
    .select({
      query: helpSearchDaily.query,
      count: sql<number>`sum(${helpSearchDaily.count})::int`,
      lastDay: sql<string>`max(${helpSearchDaily.day})::text`,
    })
    .from(helpSearchDaily)
    .where(and(eq(helpSearchDaily.workspaceId, workspaceId), gte(helpSearchDaily.day, since)))
    .groupBy(helpSearchDaily.query)
    .having(
      decided.length
        ? or(sql`(array_agg(${helpSearchDaily.results} order by ${helpSearchDaily.day} desc))[1] = 0`, inArray(helpSearchDaily.query, decided))
        : sql`(array_agg(${helpSearchDaily.results} order by ${helpSearchDaily.day} desc))[1] = 0`,
    )
    .orderBy(sql`sum(${helpSearchDaily.count}) desc`)
    .limit(100);
  if (rows.length === 0) return [];

  const daily: { query: string; day: string; source: string; count: number }[] = await db
    .select({
      query: helpSearchDaily.query,
      day: sql<string>`${helpSearchDaily.day}::text`,
      source: helpSearchDaily.source,
      count: helpSearchDaily.count,
    })
    .from(helpSearchDaily)
    .where(
      and(
        eq(helpSearchDaily.workspaceId, workspaceId),
        gte(helpSearchDaily.day, since),
        inArray(helpSearchDaily.query, rows.map((row) => row.query)),
      ),
    )
    .orderBy(desc(helpSearchDaily.day));

  const byQuery = new Map<string, Map<string, HelpSearchDay>>();
  for (const row of daily) {
    const days = byQuery.get(row.query) ?? new Map<string, HelpSearchDay>();
    const day = days.get(row.day) ?? { day: row.day, search: 0, ai: 0 };
    if (row.source === "ai") day.ai += Number(row.count);
    else day.search += Number(row.count);
    days.set(row.day, day);
    byQuery.set(row.query, days);
  }
  return rows.map((row) => ({
    ...row,
    count: Number(row.count),
    days: [...(byQuery.get(row.query)?.values() ?? [])],
    status: decisions.get(row.query)?.status ?? "open",
    decision: decisions.get(row.query)?.decision ?? null,
  }));
}
