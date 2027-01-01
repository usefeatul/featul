/*
 * A person's Appearance settings (Paper "Settings · Appearance options (round 2)",
 * 2 · Everything as pictures). They are saved to the person's account
 * (user_preference) so they follow them to every device, and copied into a
 * cookie so the server can draw the first paint with them and nothing jumps.
 */

export const PREFS_COOKIE = "featul-prefs";

export type Theme = "system" | "light" | "dark";
export type OpenIn = "peek" | "page";
export type TextSize = "small" | "default" | "large";
export type Rows = "compact" | "comfortable";
export type Dates = "relative" | "exact";
export type StartPage = "requests" | "roadmap" | "changelog" | "help";

export type Prefs = {
  theme: Theme;
  openIn: OpenIn;
  textSize: TextSize;
  rows: Rows;
  dates: Dates;
  startPage: StartPage;
  reduceMotion: boolean;
};

export const DEFAULT_PREFS: Prefs = {
  theme: "system",
  openIn: "peek",
  textSize: "default",
  rows: "comfortable",
  dates: "relative",
  startPage: "requests",
  reduceMotion: false,
};

const pick = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

/** The cookie's settings, with anything missing or unknown back at its default. */
export function parsePrefs(raw: string | undefined | null): Prefs {
  let data: Record<string, unknown> = {};
  try {
    data = raw ? (JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  return normalizePrefs(data);
}

/** Saved settings from anywhere (the cookie, the account), made whole and safe. */
export function normalizePrefs(data: Record<string, unknown> | null | undefined): Prefs {
  data = data ?? {};
  return {
    theme: pick(data.theme, ["system", "light", "dark"], DEFAULT_PREFS.theme),
    openIn: pick(data.openIn, ["peek", "page"], DEFAULT_PREFS.openIn),
    textSize: pick(data.textSize, ["small", "default", "large"], DEFAULT_PREFS.textSize),
    rows: pick(data.rows, ["compact", "comfortable"], DEFAULT_PREFS.rows),
    dates: pick(data.dates, ["relative", "exact"], DEFAULT_PREFS.dates),
    startPage: pick(data.startPage, ["requests", "roadmap", "changelog", "help"], DEFAULT_PREFS.startPage),
    reduceMotion: data.reduceMotion === true,
  };
}

export function serializePrefs(prefs: Prefs): string {
  return encodeURIComponent(JSON.stringify(prefs));
}

/**
 * The settings as attributes on <html>, which globals.css reads: text size as
 * zoom, row height, motion, and whether rows open a side peek.
 */
export function prefsAttributes(prefs: Prefs): Record<string, string> {
  return {
    "data-open-in": prefs.openIn,
    "data-text-size": prefs.textSize,
    "data-rows": prefs.rows,
    "data-dates": prefs.dates,
    ...(prefs.reduceMotion ? { "data-reduce-motion": "" } : {}),
  };
}

const START_PATHS: Record<StartPage, string> = {
  requests: "",
  roadmap: "/roadmap",
  changelog: "/changelog",
  help: "/help",
};

/** Where a workspace opens when you sign in. */
export function startPath(slug: string, prefs: Prefs): string {
  return `/workspaces/${slug}${START_PATHS[prefs.startPage]}`;
}

const exactDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const exactDayYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** "Dec 30", with the year when it isn't this one. */
export function exactDate(date: Date, now: Date = new Date()): string {
  return (date.getFullYear() === now.getFullYear() ? exactDay : exactDayYear).format(date);
}

export function samePrefs(a: Prefs, b: Prefs): boolean {
  return serializePrefs(a) === serializePrefs(b);
}
