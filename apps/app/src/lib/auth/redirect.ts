import { normalizeInternalRedirectPath } from "@/utils/path";

/** Returns a same-origin path or null if the redirect is unsafe. */
export function resolveSafeInternalRedirect(raw: string): string | null {
  const safePath = normalizeInternalRedirectPath(raw);
  return safePath || null;
}

/** Safe redirect, else the start page of the first accessible workspace, else /start. */
export async function resolveAuthenticatedAppPath(
  userId: string,
  rawRedirect: string
): Promise<string> {
  const safePath = resolveSafeInternalRedirect(rawRedirect);
  if (safePath) return safePath;

  const { findFirstAccessibleWorkspaceSlug } = await import("@/lib/workspace");
  const slug = await findFirstAccessibleWorkspaceSlug(userId);
  if (!slug) return "/start";
  // The page the person picked in Appearance to open on.
  const { readPrefs } = await import("@/lib/prefs.server");
  const { startPath } = await import("@/lib/prefs");
  return startPath(slug, (await readPrefs(userId)).prefs);
}
