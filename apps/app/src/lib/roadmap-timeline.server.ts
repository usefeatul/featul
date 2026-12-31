import { db, activityLog } from "@featul/db";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getRoadmapColumnPosts, getWorkspaceBySlug } from "@/lib/workspace";
import { toRequestItemData } from "@/lib/request/item";
import { readHasVotedForPost } from "@/lib/vote.server";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { dateToDay, dayToDate, readRoadmapDates } from "@/lib/roadmap-dates";
import type { RequestItemData } from "@/types/request";
import type { RoadmapTimelineData, TimelineBar, TimelineStatus } from "@/lib/roadmap-timeline";

const STATUSES: TimelineStatus[] = ["planned", "progress", "completed"];
const PER_STATUS = 60;
/** How long a bar runs when only one end is known. */
const DEFAULT_SPAN_DAYS = 14;
/** How far an open bar reaches past today. */
const OPEN_REACH_DAYS = 21;
/** Without planned dates, history only places an idea this far back, so old ones don't fill the view. */
const HISTORY_DAYS = 45;
/** "Recently shipped": completed ideas from this far back, the newest few. */
const SHIPPED_DAYS = 60;
const SHIPPED_MAX = 12;

function addDays(day: string, days: number) {
  const date = dayToDate(day);
  date.setDate(date.getDate() + days);
  return dateToDay(date);
}

function monthStart(day: string, offset = 0) {
  const date = dayToDate(day);
  return dateToDay(new Date(date.getFullYear(), date.getMonth() + offset, 1));
}

function monthsBetween(from: string, to: string) {
  const a = dayToDate(from);
  const b = dayToDate(to);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

/** When each idea last moved into progress and into completed, from the activity log. */
async function readStatusMoves(workspaceId: string, ids: string[]) {
  const moves = new Map<string, { progress?: string; completed?: string }>();
  if (ids.length === 0) return moves;
  const toStatus = sql<string | null>`${activityLog.metadata}->>'toStatus'`;
  const rows = await db
    .select({ id: activityLog.entityId, at: activityLog.createdAt, toStatus })
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.entity, "post"),
        inArray(activityLog.entityId, ids),
        sql`${toStatus} is not null`,
      ),
    )
    .orderBy(asc(activityLog.createdAt));
  for (const row of rows) {
    const status = normalizeRoadmapStatus(row.toStatus);
    if (status !== "progress" && status !== "completed") continue;
    const held = moves.get(row.id) ?? {};
    held[status] = dateToDay(new Date(row.at));
    moves.set(row.id, held);
  }
  return moves;
}

/**
 * The public roadmap as a timeline. Dates the team planned win; otherwise an idea's history
 * places it: under way since it moved into progress, shipped when it was completed.
 * Planned ideas with no dates wait under the timeline.
 */
export async function getRoadmapTimeline(slug: string, opts?: { search?: string }): Promise<RoadmapTimelineData> {
  const today = dateToDay(new Date());
  const empty: RoadmapTimelineData = { from: monthStart(today, -1), months: 6, today, rows: [], unscheduled: [] };
  const ws = await getWorkspaceBySlug(slug);
  if (!ws) return empty;

  const byStatus = await Promise.all(
    STATUSES.map(async (status) => {
      const rows = await getRoadmapColumnPosts(slug, status, { limit: PER_STATUS, search: opts?.search });
      return rows.map((row) => ({ status, row }));
    }),
  );
  const all = byStatus.flat();
  const moves = await readStatusMoves(
    ws.id,
    all.map(({ row }) => row.id),
  );

  const placed: Array<{ item: RequestItemData; bar: TimelineBar }> = [];
  const unscheduled: RequestItemData[] = [];

  const voted = await Promise.all(all.map(({ row }) => readHasVotedForPost(row.id)));
  for (const [index, { status, row }] of all.entries()) {
    const item = toRequestItemData({ ...row, hasVoted: voted[index] });
    // The metadata stays on the server; the page only needs the bar.
    delete (item as { metadata?: unknown }).metadata;
    const set = readRoadmapDates((row as { metadata?: unknown }).metadata);
    const moved = moves.get(row.id) ?? {};
    const touched = dateToDay(new Date(row.updatedAt ?? row.createdAt));
    const planned = Boolean(set.start || set.end);
    let start: string | null = set.start;
    let end: string | null = set.end;
    let openEnd = false;

    if (status === "completed") {
      end = end ?? moved.completed ?? touched;
      if (!start) {
        const since = moved.progress ?? addDays(end, -DEFAULT_SPAN_DAYS);
        const floor = addDays(end, -HISTORY_DAYS);
        start = since < floor ? floor : since;
      }
    } else if (status === "progress") {
      if (!start) {
        const since = moved.progress ?? touched;
        const floor = addDays(today, -HISTORY_DAYS);
        start = since < floor ? floor : since;
      }
      if (!end) {
        openEnd = true;
        end = addDays(start > today ? start : today, OPEN_REACH_DAYS);
      }
    } else {
      if (!start && !end) {
        unscheduled.push(item);
        continue;
      }
      start = start ?? addDays(end!, -DEFAULT_SPAN_DAYS);
      end = end ?? addDays(start, DEFAULT_SPAN_DAYS);
    }
    if (start > end!) start = end!;
    placed.push({ item, bar: { status, start, end: end!, openEnd, planned } });
  }

  // Only what shipped lately: old wins would push what's under way down the page.
  const shippedSince = addDays(today, -SHIPPED_DAYS);
  const recent = placed
    .filter(({ bar }) => bar.status === "completed" && bar.end >= shippedSince)
    .sort((a, b) => b.bar.end.localeCompare(a.bar.end))
    .slice(0, SHIPPED_MAX);
  placed.splice(0, placed.length, ...placed.filter(({ bar }) => bar.status !== "completed"), ...recent);

  // Enough months to show what's there, never fewer than six, from three months back to a year ahead.
  const earliest = placed.reduce((min, { bar }) => (bar.start < min ? bar.start : min), today);
  const latest = placed.reduce((max, { bar }) => (bar.end > max ? bar.end : max), today);
  const floor = monthStart(today, -3);
  const ceiling = monthStart(today, 12);
  let from = [monthStart(earliest), monthStart(today, -1)].sort()[0]!;
  if (from < floor) from = floor;
  // Room for what's next, even before anything is planned there.
  const ahead = monthStart(today, 3);
  let lastMonth = [monthStart(latest), ceiling].sort()[0]!;
  if (lastMonth < ahead) lastMonth = ahead;
  const months = Math.max(monthsBetween(from, lastMonth) + 1, 6);
  const until = monthStart(from, months);

  const rows = placed
    .filter(({ bar }) => bar.end >= from && bar.start < until)
    .map(({ item, bar }) => ({ item, bar: { ...bar, start: bar.start < from ? from : bar.start } }))
    .sort(
      (a, b) =>
        a.bar.start.localeCompare(b.bar.start) ||
        STATUSES.indexOf(a.bar.status) - STATUSES.indexOf(b.bar.status) ||
        b.item.upvotes - a.item.upvotes,
    );

  return { from, months, today, rows, unscheduled };
}
