import { db, workspace, board, changelogEntry, user } from "@featul/db";
import { getRelatedPosts, type RelatedPost } from "@featul/api/changelog/related";
import { fetchWorkspaceChangelogTags } from "@featul/api/changelog/tags";
import { and, eq, asc, desc, or, sql, type SQL } from "drizzle-orm";
import type { JSONContent } from "@featul/editor";
import type { ChangelogGroup, ChangelogView } from "@/lib/changelog/view";

export interface WorkspaceTag {
    id: string;
    name: string;
    slug: string;
    color?: string | null;
}

export interface ChangelogEntryData {
    id: string;
    title: string;
    slug: string;
    content: JSONContent;
    summary?: string | null;
    coverImage?: string | null;
    authorId: string;
    /** Credited authors; empty on entries saved before co-authors. */
    authorIds?: string[];
    authorName?: string | null;
    authorImage?: string | null;
    status: "draft" | "published";
    tags: string[]; // Tag IDs
    relatedPostIds?: string[];
    /** Where an imported entry came from, e.g. "notra". */
    sourceProvider?: string | null;
    publishedAt?: Date | null;
    scheduledAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface ChangelogEntryWithTags extends Omit<ChangelogEntryData, 'tags'> {
    tags: WorkspaceTag[]; // Resolved tags
}

export interface ChangelogListData {
    entries: ChangelogEntryWithTags[];
    total: number;
    availableTags: WorkspaceTag[];
    /** Matching entries per table group, across every page. */
    groupCounts: Record<ChangelogGroup, number>;
}

/** All workspace tags, name-sorted, for changelog pickers. */
async function getWorkspaceTags(workspaceId: string): Promise<WorkspaceTag[]> {
    return fetchWorkspaceChangelogTags({ db, workspaceId });
}

const isScheduled = sql`(${changelogEntry.status} = 'draft' and ${changelogEntry.scheduledAt} is not null)`;
const groupKey = sql<string>`case when ${changelogEntry.status} = 'published' then 'published' when ${changelogEntry.scheduledAt} is not null then 'scheduled' else 'draft' end`;
/** The date the table shows: when it goes live, went live, or was last edited. */
const shownDate = sql`case when ${changelogEntry.status} = 'published' then coalesce(${changelogEntry.publishedAt}, ${changelogEntry.createdAt}) when ${changelogEntry.scheduledAt} is not null then ${changelogEntry.scheduledAt} else ${changelogEntry.updatedAt} end`;

function viewConditions(view: ChangelogView): SQL[] {
    const conditions: (SQL | undefined)[] = [];
    if (view.status === "scheduled") conditions.push(isScheduled);
    if (view.status === "draft") {
        conditions.push(sql`(${changelogEntry.status} = 'draft' and ${changelogEntry.scheduledAt} is null)`);
    }
    if (view.status === "published") conditions.push(eq(changelogEntry.status, "published"));
    if (view.tag) {
        conditions.push(sql`${changelogEntry.tags}::jsonb @> ${JSON.stringify([view.tag])}::jsonb`);
    }
    if (view.author) {
        // Entries saved before co-authors credit only their creator.
        conditions.push(
            or(
                sql`${changelogEntry.authorIds}::jsonb @> ${JSON.stringify([view.author])}::jsonb`,
                and(sql`${changelogEntry.authorIds}::jsonb = '[]'::jsonb`, eq(changelogEntry.authorId, view.author)),
            ),
        );
    }
    return conditions.filter((condition): condition is SQL => Boolean(condition));
}

/** Scheduled, then drafts, then published; each group in the picked order. */
function groupedOrder(view: ChangelogView): SQL[] {
    const group = sql`case when ${changelogEntry.status} = 'published' then 2 when ${changelogEntry.scheduledAt} is not null then 0 else 1 end`;
    if (view.sort === "title") return [asc(group), asc(sql`lower(${changelogEntry.title})`)];
    if (view.sort === "oldest") return [asc(group), asc(shownDate)];
    // Newest first, except that what goes live soonest leads the scheduled group.
    return [asc(group), asc(sql`case when ${isScheduled} then ${changelogEntry.scheduledAt} end`), desc(shownDate)];
}

/** Paginated changelog entries with resolved tags; null if no changelog board. */
export async function getChangelogListData(
    workspaceSlug: string,
    options?: {
        status?: "draft" | "published";
        limit?: number;
        offset?: number;
        /** Order by table group and apply the table's filters; the classic list leaves this off. */
        grouped?: ChangelogView;
    }
): Promise<ChangelogListData | null> {
    const [ws] = await db
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.slug, workspaceSlug))
        .limit(1);

    if (!ws) return null;

    const [b] = await db
        .select({ id: board.id })
        .from(board)
        .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "changelog")))
        .limit(1);

    if (!b) return null;

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const view = options?.grouped;

    const whereConditions = [eq(changelogEntry.boardId, b.id), ...(view ? viewConditions(view) : [])];
    if (options?.status) {
        whereConditions.push(eq(changelogEntry.status, options.status));
    }

    const countRows = await db
        .select({ group: groupKey, count: sql<number>`count(*)::int` })
        .from(changelogEntry)
        .where(and(...whereConditions))
        .groupBy(sql`1`);

    const groupCounts: Record<ChangelogGroup, number> = { scheduled: 0, draft: 0, published: 0 };
    for (const row of countRows) groupCounts[row.group as ChangelogGroup] = row.count;
    const total = countRows.reduce((sum, row) => sum + row.count, 0);

    const entries = await db
        .select({
            id: changelogEntry.id,
            title: changelogEntry.title,
            slug: changelogEntry.slug,
            content: changelogEntry.content,
            summary: changelogEntry.summary,
            coverImage: changelogEntry.coverImage,
            authorId: changelogEntry.authorId,
            authorIds: changelogEntry.authorIds,
            status: changelogEntry.status,
            tags: changelogEntry.tags,
            relatedPostIds: changelogEntry.relatedPostIds,
            sourceProvider: changelogEntry.sourceProvider,
            publishedAt: changelogEntry.publishedAt,
            scheduledAt: changelogEntry.scheduledAt,
            createdAt: changelogEntry.createdAt,
            updatedAt: changelogEntry.updatedAt,
            authorName: user.name,
            authorImage: user.image,
        })
        .from(changelogEntry)
        // The table names the first credited author; the classic list names who created the entry.
        .leftJoin(
            user,
            view
                ? eq(user.id, sql`coalesce(${changelogEntry.authorIds}::jsonb ->> 0, ${changelogEntry.authorId})`)
                : eq(changelogEntry.authorId, user.id),
        )
        .where(and(...whereConditions))
        .orderBy(
            ...(view
                ? groupedOrder(view)
                : [desc(sql`coalesce(${changelogEntry.publishedAt}, ${changelogEntry.createdAt})`)]),
            desc(changelogEntry.createdAt)
        )
        .limit(limit)
        .offset(offset);

    // Get workspace tags for the dropdown
    const availableTags = await getWorkspaceTags(ws.id);

    const tagsMap = new Map(availableTags.map((t) => [t.id, t]));

    const entriesWithTags = entries.map((e) => ({
        ...e,
        status: e.status as "draft" | "published",
        content: e.content as JSONContent,
        tags: (e.tags as string[]).map((id) => tagsMap.get(id)).filter(Boolean) as WorkspaceTag[],
    }));

    return {
        entries: entriesWithTags,
        total,
        availableTags,
        groupCounts,
    };
}

/** Workspace tags for changelog filters; empty if the workspace is missing. */
export async function getChangelogTags(workspaceSlug: string): Promise<WorkspaceTag[]> {
    const [ws] = await db
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.slug, workspaceSlug))
        .limit(1);

    if (!ws) return [];

    return getWorkspaceTags(ws.id);
}

/** Single changelog entry plus tag options for the editor. */
export async function getChangelogEntryForEdit(
    workspaceSlug: string,
    entryId: string
): Promise<{ entry: ChangelogEntryData; availableTags: WorkspaceTag[] } | null> {
    const [ws] = await db
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.slug, workspaceSlug))
        .limit(1);

    if (!ws) return null;

    const [b] = await db
        .select({ id: board.id })
        .from(board)
        .where(and(eq(board.workspaceId, ws.id), eq(board.systemType, "changelog")))
        .limit(1);

    if (!b) return null;

    const [entry] = await db
        .select()
        .from(changelogEntry)
        .where(and(eq(changelogEntry.id, entryId), eq(changelogEntry.boardId, b.id)))
        .limit(1);

    if (!entry) return null;

    // Get workspace tags for the dropdown
    const availableTags = await getWorkspaceTags(ws.id);

    return {
        entry: {
            ...entry,
            status: entry.status as "draft" | "published",
            content: entry.content as JSONContent,
            tags: entry.tags as string[],
        },
        availableTags,
    };
}

/** The entry open in the side peek, with the requests it links, so a refresh paints the panel complete. */
export async function getChangelogPeekData(
    workspaceSlug: string,
    entryId: string
): Promise<{ entry: ChangelogEntryData; availableTags: WorkspaceTag[]; linked: RelatedPost[] } | null> {
    const data = await getChangelogEntryForEdit(workspaceSlug, entryId);
    if (!data) return null;
    const ids = data.entry.relatedPostIds ?? [];
    if (ids.length === 0) return { ...data, linked: [] };
    const [ws] = await db
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.slug, workspaceSlug))
        .limit(1);
    return { ...data, linked: ws ? await getRelatedPosts(db, ws.id, { ids, withVotes: true }) : [] };
}
