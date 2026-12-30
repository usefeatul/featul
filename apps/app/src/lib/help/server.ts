import { and, eq } from "drizzle-orm";
import { db, workspace, workspaceMember } from "@featul/db";
import { getHelpAnalytics, helpAnalyticsAccess } from "@featul/api/help/analytics";
import {
  getHelpFeedbackDetail,
  getHelpReaderFeedback,
  getHelpSearchGaps,
  getHelpSuggestions,
} from "@featul/api/help/insights";
import { findBrokenHelpLinks } from "@featul/api/help/links";
import { getWorkspaceAccessPlan } from "@featul/api/shared/access";
import { requireSignedInUser } from "@/lib/auth/server";

/*
 * The help center pages load their data with the page, so they arrive filled in. Each entry
 * matches the query its page reads; on any failure it is left out and the page asks itself.
 */

type Seed = { queryKey: readonly unknown[]; data: unknown; updatedAt?: number };
type Workspace = { id: string; manager: boolean };

/** The workspace, if the signed-in user belongs to it. */
async function memberWorkspace(slug: string): Promise<Workspace | null> {
  const user = await requireSignedInUser(`/workspaces/${slug}/help`);
  const [ws] = await db
    .select({ id: workspace.id, ownerId: workspace.ownerId })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1);
  if (!ws) return null;
  if (ws.ownerId === user.id) return { id: ws.id, manager: true };
  const [member] = await db
    .select({ role: workspaceMember.role, permissions: workspaceMember.permissions })
    .from(workspaceMember)
    .where(
      and(
        eq(workspaceMember.workspaceId, ws.id),
        eq(workspaceMember.userId, user.id),
        eq(workspaceMember.isActive, true),
      ),
    )
    .limit(1);
  if (!member) return null;
  const permissions = (member.permissions ?? {}) as Record<string, boolean>;
  return { id: ws.id, manager: member.role === "admin" || permissions.canManageBoards === true };
}

async function seed(slug: string, load: (ws: Workspace) => Promise<Seed[]>): Promise<Seed[]> {
  const ws = await memberWorkspace(slug);
  if (!ws) return [];
  return load(ws).catch((error) => {
    console.error("[help] Couldn't load with the page", error);
    return [];
  });
}

const insight = (slug: string, key: string, data: unknown, updatedAt?: number): Seed => ({
  queryKey: ["help-insights", slug, key],
  data,
  updatedAt,
});

export const seedSuggestions = (slug: string) =>
  seed(slug, async (ws) => [insight(slug, "suggestions", { items: await getHelpSuggestions(db, ws.id) })]);

export const seedReaderFeedback = (slug: string, peek?: string) =>
  seed(slug, async (ws) => {
    const [items, detail] = await Promise.all([
      getHelpReaderFeedback(db, ws.id),
      // A refresh with the side peek open loads its article too.
      peek
        ? getWorkspaceAccessPlan(ws.id).then((plan) =>
            getHelpFeedbackDetail(db, ws.id, peek, helpAnalyticsAccess(plan).trends),
          )
        : null,
    ]);
    return [
      insight(slug, "feedback", { items }),
      ...(peek && detail ? [insight(slug, `feedback-${peek}`, detail)] : []),
    ];
  });

export const seedSearchGaps = (slug: string) =>
  seed(slug, async (ws) => {
    const allowed = helpAnalyticsAccess(await getWorkspaceAccessPlan(ws.id)).searches;
    return [insight(slug, "gaps", { allowed, items: allowed ? await getHelpSearchGaps(db, ws.id) : [] })];
  });

/**
 * Only our own pages are checked here, as asking other sites can take many seconds. The page
 * then runs the full check behind what it shows, which the old timestamp asks it to do.
 */
export const seedBrokenLinks = (slug: string) =>
  seed(slug, async (ws) => {
    if (!ws.manager) return [];
    const report = await findBrokenHelpLinks(db, ws.id, { external: false });
    return [insight(slug, "links", report, report.partial ? 1 : undefined)];
  });

/** The range the analytics page opens on. */
export const seedAnalytics = (slug: string, days = 30) =>
  seed(slug, async (ws) => [
    {
      queryKey: ["help-analytics", slug, days],
      data: await getHelpAnalytics(db, ws.id, await getWorkspaceAccessPlan(ws.id), days),
    },
  ]);
