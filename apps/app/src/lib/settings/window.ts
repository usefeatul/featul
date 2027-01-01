"use client";

/**
 * Settings open as a window over the page you are on (`?settings=branding`).
 * Phones, too narrow for the window, get the `/settings/{section}` page instead.
 */
export const SETTINGS_PARAM = "settings";

/** True when a settings link should open the window: everywhere but phones. */
export function canOpenSettingsWindow() {
  if (typeof window === "undefined") return false;
  // Tablets in portrait (iPad mini is 744px) get the window too; only phones keep the page.
  return window.matchMedia("(min-width: 46rem)").matches;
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
