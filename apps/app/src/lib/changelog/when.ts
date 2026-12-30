/** Reads a typed publish time such as "fri 3pm" or "jan 12 at 9:30", in the reader's own time zone. English only. */

export type When = {
  date: Date;
  /** A day was named, rather than worked out from a time alone. */
  namedDay: boolean;
};

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

type Time = { hours: number; minutes: number };

const MORNING: Time = { hours: 9, minutes: 0 };
const PARTS_OF_DAY: Record<string, Time> = {
  noon: { hours: 12, minutes: 0 },
  midnight: { hours: 0, minutes: 0 },
  morning: MORNING,
  afternoon: { hours: 14, minutes: 0 },
  evening: { hours: 18, minutes: 0 },
};

/** Position of a name written in full or cut to three letters or more; -1 when it is none of them. */
function indexOfName(names: string[], word: string) {
  if (word.length < 3) return -1;
  return names.findIndex((name) => name.startsWith(word === "weds" ? "wed" : word));
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function at(day: Date, time: Time) {
  const date = new Date(day);
  date.setHours(time.hours, time.minutes, 0, 0);
  return date;
}

/** The given day, or null for one the calendar doesn't have, such as 30 February. */
function calendarDay(year: number, month: number, day: number) {
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

/** Takes the time out of the phrase, leaving the words that name the day. */
function splitTime(phrase: string): { rest: string; time: Time | null } | null {
  let time: Time | null = null;
  const take = (pattern: RegExp, read: (match: RegExpMatchArray) => Time | null) => {
    if (time) return true;
    const match = phrase.match(pattern);
    if (!match) return true;
    time = read(match);
    phrase = phrase.replace(match[0], " ").replace(/\s+/g, " ").trim();
    return time !== null;
  };
  const clock = (hours: number, minutes: number) => (hours < 24 && minutes < 60 ? { hours, minutes } : null);

  const valid =
    take(/\b(?:at )?(\d{1,2})(?::(\d{2}))?([ap])m\b/, ([, hour, minute = "0", half]) => {
      const hours = Number(hour);
      if (hours < 1 || hours > 12) return null;
      return clock((hours % 12) + (half === "p" ? 12 : 0), Number(minute));
    }) &&
    take(/\b(?:at )?(\d{1,2}):(\d{2})\b/, ([, hour, minute]) => clock(Number(hour), Number(minute))) &&
    take(/\bat (\d{1,2})$/, ([, hour]) => bareHour(Number(hour))) &&
    take(/\b(?:at |in the )?(noon|midnight|morning|afternoon|evening)\b/, ([, part]) => PARTS_OF_DAY[part!] ?? null);

  return valid ? { rest: phrase, time } : null;
}

/** An hour on its own means working hours: 3 is the afternoon, 9 the morning. */
function bareHour(hour: number): Time | null {
  if (hour > 23) return null;
  return { hours: hour >= 1 && hour <= 7 ? hour + 12 : hour, minutes: 0 };
}

/** The day a phrase names, read at the given time; null when it names none. */
function readDay(phrase: string, time: Time | null, now: Date): Date | null {
  const usual = time ?? MORNING;
  if (phrase === "today") return at(now, usual);
  if (phrase === "tonight") return at(now, time ?? PARTS_OF_DAY.evening!);
  if (/^(tomorrow|tmrw|tmr|tom)$/.test(phrase)) return at(addDays(now, 1), usual);
  if (phrase === "next week") return at(addDays(now, (8 - now.getDay()) % 7 || 7), usual);
  if (phrase === "next month") return at(new Date(now.getFullYear(), now.getMonth() + 1, 1), usual);

  const weekday = phrase.match(/^(next )?([a-z]+)$/);
  const target = weekday ? indexOfName(WEEKDAYS, weekday[2]!) : -1;
  if (weekday && target >= 0) {
    let ahead = (target - now.getDay() + 7) % 7;
    if (ahead === 0 && (weekday[1] || at(now, usual) <= now)) ahead = 7;
    return at(addDays(now, ahead), usual);
  }

  const later = phrase.match(/^in (\d{1,3}|an?) (minute|min|hour|hr|day|week|wk|month)s?$/);
  if (later) {
    const count = later[1]!.startsWith("a") ? 1 : Number(later[1]);
    const unit = later[2]!;
    if (unit === "day") return at(addDays(now, count), usual);
    if (unit === "week" || unit === "wk") return at(addDays(now, count * 7), usual);
    if (unit === "month") {
      const month = new Date(now.getFullYear(), now.getMonth() + count, 1);
      const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      month.setDate(Math.min(now.getDate(), last));
      return at(month, usual);
    }
    // Minutes and hours say the time themselves.
    if (time) return null;
    const soon = new Date(now.getTime() + count * (unit.startsWith("h") ? 3_600_000 : 60_000));
    soon.setSeconds(0, 0);
    return soon;
  }

  const iso = phrase.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const day = calendarDay(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return day && at(day, usual);
  }

  const monthFirst = phrase.match(/^([a-z]+) (\d{1,2})(?: (\d{4}))?$/);
  const dayFirst = phrase.match(/^(\d{1,2}) (?:of )?([a-z]+)(?: (\d{4}))?$/);
  const word = monthFirst?.[1] ?? dayFirst?.[2];
  const month = word ? indexOfName(MONTHS, word) : -1;
  if (month < 0) return null;
  const number = Number(monthFirst?.[2] ?? dayFirst?.[1]);
  const year = monthFirst?.[3] ?? dayFirst?.[3];
  if (year) {
    const day = calendarDay(Number(year), month, number);
    return day && at(day, usual);
  }
  // Without a year it is the next such day, today included.
  const thisYear = calendarDay(now.getFullYear(), month, number);
  const day = thisYear && thisYear >= at(now, { hours: 0, minutes: 0 }) ? thisYear : calendarDay(now.getFullYear() + 1, month, number);
  return day && at(day, usual);
}

export function parseWhen(input: string, now: Date): When | null {
  const phrase = input
    .toLowerCase()
    .replace(/,/g, " ")
    .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
    // "3 p.m.", "3 p" and "3pm" are one thing.
    .replace(/(\d)\s*([ap])\.?(m\.?)?(?![a-z])/g, "$1$2m")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^on /, "");
  if (!phrase) return null;

  const split = splitTime(phrase);
  if (!split) return null;
  const { rest, time } = split;

  if (!rest) {
    if (!time) return null;
    const today = at(now, time);
    return { date: today > now ? today : at(addDays(now, 1), time), namedDay: false };
  }

  const date = readDay(rest, time, now);
  if (date) return { date, namedDay: true };

  // "fri 3": a number left over after the day is the hour.
  const trailing = time ? null : rest.match(/^(.+) (\d{1,2})$/);
  const hour = trailing ? bareHour(Number(trailing[2])) : null;
  const named = hour && readDay(trailing![1]!, hour, now);
  return named ? { date: named, namedDay: true } : null;
}

/** A date written so that `parseWhen` reads it back, to put in the field after a pick. */
export function formatTyped(date: Date, now: Date) {
  const day = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const assumed = parseWhen(`${day} ${time}`, now);
  const year = assumed?.date.getFullYear() === date.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${day}${year}, ${time}`;
}
