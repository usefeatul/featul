import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, userPreference } from "@featul/db";
import { PREFS_COOKIE, normalizePrefs, parsePrefs, type Prefs } from "@/lib/prefs";

/**
 * The person's Appearance settings: the ones saved to their account when there
 * are any, else this browser's cookie. `saved` says whether the account has them.
 */
export const readPrefs = cache(async function readPrefs(
  userId: string | null | undefined,
): Promise<{ prefs: Prefs; saved: boolean }> {
  if (userId) {
    try {
      const [row] = await db
        .select({ prefs: userPreference.prefs })
        .from(userPreference)
        .where(eq(userPreference.userId, userId))
        .limit(1);
      if (row) return { prefs: normalizePrefs(row.prefs), saved: true };
    } catch {
      // Fall back to the cookie if the account can't be read.
    }
  }
  return { prefs: parsePrefs((await cookies()).get(PREFS_COOKIE)?.value), saved: false };
});
