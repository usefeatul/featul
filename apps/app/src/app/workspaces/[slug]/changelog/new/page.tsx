import { getServerSession } from "@featul/auth/session";
import { createPageMetadata } from "@/lib/seo";
import { ChangelogEditor } from "@/components/changelog/ChangelogEditor";
import { getChangelogTags } from "../data";
import { cookies } from "next/headers";
import { ASSISTANT_PANEL_COOKIE } from "@/lib/changelog/panel";
import { PANEL_WIDTH_COOKIES, parsePanelWidth } from "@/lib/panel";

export const revalidate = 0;

export const metadata = createPageMetadata({
    title: "New Changelog Entry",
    description: "Create a new changelog entry",
});

type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ link?: string | string[]; text?: string | string[] }>;
};

/** A help article's address to start the post with, from an article's Next step; anything else is ignored. */
function articleLink(link: unknown, text: unknown) {
    if (typeof link !== "string" || link.length > 2048) return null;
    let url: URL;
    try {
        url = new URL(link);
    } catch {
        return null;
    }
    if (!["http:", "https:"].includes(url.protocol) || !url.pathname.includes("/help/articles/")) return null;
    const words = typeof text === "string" && text.trim() ? text.trim().slice(0, 256) : link;
    return {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: words, marks: [{ type: "link", attrs: { href: link } }] }] }],
    };
}

export default async function NewChangelogPage({ params, searchParams }: Props) {
    const { slug } = await params;
    const { link, text } = await searchParams;
    const linked = articleLink(link, text);

    const [tags, session] = await Promise.all([getChangelogTags(slug), getServerSession()]);
    const cookieStore = await cookies();
    const preference = cookieStore.get(ASSISTANT_PANEL_COOKIE)?.value;

    return (
        <ChangelogEditor
            workspaceSlug={slug}
            mode="create"
            initialAiOpen={preference !== "false"}
            initialAiWidth={parsePanelWidth(cookieStore.get(PANEL_WIDTH_COOKIES.assistant)?.value)}
            availableTags={tags}
            initialAuthorIds={session?.user?.id ? [session.user.id] : []}
            initialData={linked ? { title: "", content: linked, tags: [], status: "draft" } : undefined}
        />
    );
}
