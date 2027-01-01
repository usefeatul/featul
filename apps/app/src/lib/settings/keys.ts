/**
 * Shared by the settings window (client), the workspace layout (server) and
 * the proxy, so they agree on where the window's data lives.
 */

/** The query that holds everything the settings window shows. */
export function settingsWindowKey(slug: string) {
  return ["settings-window", slug] as const;
}

/**
 * The proxy copies `?settings=` into this request header, since layouts can't
 * read the address. On a refresh with the window open, the layout then loads
 * the window's data with the page, so it paints filled in.
 */
export const SETTINGS_SECTION_HEADER = "x-featul-settings-section";

/** Lists some sections load on their own. The layout loads them too on a refresh with that section open. */
export const helpImportStatusKey = (slug: string) => ["help-import-status", slug] as const;
export const helpGithubStatusKey = (slug: string) => ["help-github-status", slug] as const;
export const apiKeysKey = (slug: string) => ["api-keys", slug] as const;
