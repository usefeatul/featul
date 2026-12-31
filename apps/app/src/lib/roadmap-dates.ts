/**
 * Planned dates for an idea on the roadmap timeline. They live in the post's metadata as
 * `roadmap: { start, end }`, each a calendar day ("2026-12-01") or null.
 */
export type RoadmapDates = { start: string | null; end: string | null };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function readDay(value: unknown): string | null {
  return typeof value === "string" && DAY.test(value) ? value : null;
}

/** The dates the team set, from a post's metadata. */
export function readRoadmapDates(metadata: unknown): RoadmapDates {
  const roadmap = (metadata as { roadmap?: Record<string, unknown> } | null | undefined)?.roadmap;
  return { start: readDay(roadmap?.start), end: readDay(roadmap?.end) };
}

/** True when the team set at least one of the dates. */
export function hasRoadmapDates(dates: RoadmapDates) {
  return Boolean(dates.start || dates.end);
}

/** A calendar day as a local date at midnight, so formatting never slips a day. */
export function dayToDate(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

/** The calendar day of a date, in local time. */
export function dateToDay(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const SHORT_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** "Dec 1 → Jan 25, 2027", "From Dec 1, 2026", "By Jan 25, 2027". */
export function formatRoadmapDates(dates: RoadmapDates) {
  const start = dates.start ? dayToDate(dates.start) : null;
  const end = dates.end ? dayToDate(dates.end) : null;
  if (start && end) {
    const sameYear = start.getFullYear() === end.getFullYear();
    return `${(sameYear ? SHORT : SHORT_YEAR).format(start)} → ${SHORT_YEAR.format(end)}`;
  }
  if (start) return `From ${SHORT_YEAR.format(start)}`;
  if (end) return `By ${SHORT_YEAR.format(end)}`;
  return "";
}
