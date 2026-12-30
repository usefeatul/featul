import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ASSISTANT_PANEL_COOKIE } from "@/lib/changelog/panel";
import { PANEL_WIDTH_COOKIES, parsePanelWidth } from "@/lib/panel";
import { createPageMetadata } from "@/lib/seo";
import { ChangelogEditor } from "@/components/changelog/ChangelogEditor";
import { getChangelogEntryForEdit } from "../../data";
import { getEntryAuthorIds } from "@featul/api/changelog/authors";
import { getDashboardDesign } from "@/lib/dashboard/server";

export const revalidate = 0;

export const metadata = createPageMetadata({
    title: "Edit Changelog Entry",
    description: "Edit changelog entry",
});

type Props = { params: Promise<{ slug: string; entryId: string }> };

export default async function EditChangelogPage({ params }: Props) {
    const { slug, entryId } = await params;

    const data = await getChangelogEntryForEdit(slug, entryId);

    if (!data) {
        return notFound();
    }

    const { entry, availableTags } = data;
    const cookieStore = await cookies();
    // The new page docks the assistant until it is closed; the classic one waits to be asked.
    const preference = cookieStore.get(ASSISTANT_PANEL_COOKIE)?.value;
    const classic = (await getDashboardDesign()) === "classic";
    const initialAiOpen = classic ? preference === "true" : preference !== "false";

    return (
        <ChangelogEditor
            workspaceSlug={slug}
            mode="edit"
            initialAiOpen={initialAiOpen}
            initialAiWidth={parsePanelWidth(cookieStore.get(PANEL_WIDTH_COOKIES.assistant)?.value)}
            entryId={entryId}
            initialData={{
                title: entry.title,
                content: entry.content,
                summary: entry.summary,
                coverImage: entry.coverImage,
                tags: entry.tags,
                relatedPostIds: entry.relatedPostIds,
                status: entry.status,
                scheduledAt: entry.scheduledAt ?? null,
                publishedAt: entry.publishedAt ?? null,
                slug: entry.slug,
            }}
            availableTags={availableTags}
            initialAuthorIds={getEntryAuthorIds(entry)}
        />
    );
}
