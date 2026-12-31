"use client";

/**
 * Settings open as a window over the page you are on (`?settings=branding`), or
 * as the full `/settings/{section}` page. Each person picks which in Appearance;
 * phones and the classic dashboard always get the full page.
 */
export const SETTINGS_PARAM = "settings";

export const SETTINGS_MODE_COOKIE = "featul_settings_mode";

export type SettingsMode = "window" | "page";

export function readSettingsMode(): SettingsMode {
  if (typeof document === "undefined") return "window";
  const match = document.cookie.match(new RegExp(`(?:^|; )${SETTINGS_MODE_COOKIE}=([^;]*)`));
  return match?.[1] === "page" ? "page" : "window";
}

export function writeSettingsMode(mode: SettingsMode) {
  document.cookie = `${SETTINGS_MODE_COOKIE}=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** True when a settings link should open the window instead of the page. */
export function canOpenSettingsWindow() {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.dashboard === "classic") return false;
  if (!window.matchMedia("(min-width: 64rem)").matches) return false;
  return readSettingsMode() === "window";
}

/** The current address with the window showing `section`, or closed. */
export function settingsWindowUrl(section: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (section) params.set(SETTINGS_PARAM, section);
  else params.delete(SETTINGS_PARAM);
  const query = params.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

/** Opens the window on `section`. Moving between sections replaces the entry, so Back closes it. */
export function openSettingsWindow(section: string) {
  const open = new URLSearchParams(window.location.search).get(SETTINGS_PARAM);
  if (open === section) return;
  const url = settingsWindowUrl(section);
  if (open) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

export function closeSettingsWindow() {
  window.history.replaceState(null, "", settingsWindowUrl(null));
}

/** The section a `/workspaces/{slug}/settings/{section}` link points at, if it is one. */
export function settingsSectionFromPath(pathname: string, slug: string) {
  const prefix = `/workspaces/${slug}/settings/`;
  if (!pathname.startsWith(prefix)) return null;
  const section = pathname.slice(prefix.length).split(/[/?#]/)[0];
  return section || null;
}
