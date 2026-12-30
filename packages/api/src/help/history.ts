import { and, desc, eq, inArray } from "drizzle-orm";
import { helpArticleVersion } from "@featul/db";
import type { VersionText } from "./diff";

type Db = any;
type HelpVersionKind = (typeof helpArticleVersion.$inferSelect)["kind"];

/** One person's edits this close together are one version, so autosave doesn't flood the list. */
const MERGE_WINDOW_MS = 10 * 60 * 1000;
/** Older versions are dropped beyond this many per article and language. */
export const MAX_VERSIONS = 100;

type Target = { articleId: string; locale: string };

export function sameText(a: VersionText, b: VersionText) {
  return (
    a.title === b.title &&
    (a.summary ?? "") === (b.summary ?? "") &&
    JSON.stringify(a.content) === JSON.stringify(b.content)
  );
}

async function latestVersion(db: Db, { articleId, locale }: Target) {
  const [row] = await db
    .select()
    .from(helpArticleVersion)
    .where(and(eq(helpArticleVersion.articleId, articleId), eq(helpArticleVersion.locale, locale)))
    .orderBy(desc(helpArticleVersion.createdAt))
    .limit(1);
  return (row as typeof helpArticleVersion.$inferSelect | undefined) ?? null;
}

const textOf = ({ title, summary, content }: VersionText) => ({
  title,
  summary: summary ?? null,
  content: (content ?? {}) as Record<string, unknown>,
});

/**
 * Articles written before history existed have no versions. Keep what is about to be overwritten,
 * so the first change can be undone too.
 */
export async function ensureBaseline(
  db: Db,
  target: Target,
  current: VersionText & { editorId: string | null; createdAt: Date },
) {
  if (await latestVersion(db, target)) return;
  await db.insert(helpArticleVersion).values({
    ...target,
    ...textOf(current),
    kind: "created",
    editorId: current.editorId,
    createdAt: current.createdAt,
    updatedAt: current.createdAt,
  });
}

/** Writes down the text as it now is. */
export async function recordVersion(
  db: Db,
  target: Target,
  version: VersionText & { kind: HelpVersionKind; editorId: string; restoredFrom?: Date },
) {
  const now = new Date();
  const latest = await latestVersion(db, target);
  const mine = latest?.editorId === version.editorId;

  if (latest && version.kind === "edited") {
    if (sameText(latest, version)) return;
    if (latest.kind === "edited" && mine && now.getTime() - latest.updatedAt.getTime() < MERGE_WINDOW_MS) {
      await db
        .update(helpArticleVersion)
        .set({ ...textOf(version), updatedAt: now })
        .where(eq(helpArticleVersion.id, latest.id));
      return;
    }
  }
  // Publishing what was just written marks that version rather than listing it twice.
  if (latest && version.kind === "published" && latest.kind === "edited" && mine && sameText(latest, version)) {
    await db
      .update(helpArticleVersion)
      .set({ kind: "published", updatedAt: now })
      .where(eq(helpArticleVersion.id, latest.id));
    return;
  }

  // Two writes in the same millisecond would leave their order to chance.
  const at = latest && latest.createdAt >= now ? new Date(latest.createdAt.getTime() + 1) : now;
  await db.insert(helpArticleVersion).values({
    ...target,
    ...textOf(version),
    kind: version.kind,
    editorId: version.editorId,
    restoredFrom: version.restoredFrom ?? null,
    createdAt: at,
    updatedAt: at,
  });
  await trimVersions(db, target);
}

async function trimVersions(db: Db, { articleId, locale }: Target) {
  const old: { id: string }[] = await db
    .select({ id: helpArticleVersion.id })
    .from(helpArticleVersion)
    .where(and(eq(helpArticleVersion.articleId, articleId), eq(helpArticleVersion.locale, locale)))
    .orderBy(desc(helpArticleVersion.createdAt))
    .offset(MAX_VERSIONS);
  if (old.length === 0) return;
  await db.delete(helpArticleVersion).where(
    inArray(
      helpArticleVersion.id,
      old.map((row) => row.id),
    ),
  );
}
