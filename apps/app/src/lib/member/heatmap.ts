import { addDays, addWeeks, format, isAfter, startOfDay, startOfWeek } from "date-fns";

/** A day's square. Level 0 is nothing done, 4 the busiest. */
export type HeatmapDay = { key: string; date: Date; count: number; level: number; isFuture: boolean };

export type Heatmap = {
  /** Oldest week first, Sunday first within each. */
  weeks: HeatmapDay[][];
  /** Where each month's name goes, by week. */
  months: { week: number; label: string }[];
  total: number;
  /** The month the first square falls in. */
  since: string;
};

export const dayKey = (date: Date) => format(date, "yyyy-MM-dd");

/** Actions per calendar day, on the reader's own calendar. */
export function countByDay(slots: { at: string; count: number }[]) {
  const days = new Map<string, number>();
  for (const slot of slots) {
    const key = dayKey(new Date(slot.at));
    days.set(key, (days.get(key) ?? 0) + slot.count);
  }
  return days;
}

/** The last `length` weeks, ending with this one. */
export function buildHeatmap(days: Map<string, number>, length: number, today: Date): Heatmap {
  const first = addWeeks(startOfWeek(today), 1 - length);
  const end = startOfDay(today);
  const busiest = Math.max(1, ...days.values());
  // Up to four a day reads as a count; past that, squares compare to the busiest day.
  const levelOf = (count: number) => (busiest <= 4 ? count : Math.ceil((count * 4) / busiest));

  let total = 0;
  const weeks = Array.from({ length }, (_, week) =>
    Array.from({ length: 7 }, (_, day): HeatmapDay => {
      const date = addDays(first, week * 7 + day);
      const isFuture = isAfter(date, end);
      const count = isFuture ? 0 : (days.get(dayKey(date)) ?? 0);
      total += count;
      return { key: dayKey(date), date, count, level: levelOf(count), isFuture };
    }),
  );

  const months: Heatmap["months"] = [];
  weeks.forEach((week, index) => {
    const label = format(week[0]!.date, "MMM");
    if (months.at(-1)?.label === label) return;
    // A month left with only a sliver at the start would run into the next name.
    if (months.length === 1 && index - months[0]!.week < 3) months.pop();
    months.push({ week: index, label });
  });

  return { weeks, months, total, since: format(first, "MMMM") };
}
