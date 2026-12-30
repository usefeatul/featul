import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { getWorkspacePosts } from "@/lib/workspace";
import { toRequestItemData } from "@/lib/request/item";
import RoadmapBoard from "@/components/roadmap/RoadmapBoard";
import RoadmapTable from "@/components/roadmap/RoadmapTable";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { loadRequestDetailPageData } from "../requests/[post]/data";
import { readInitialCollapsedByStatus } from "@/lib/roadmap.server";
import { getServerSession } from "@featul/auth/session";
import { resolveSearchParams } from "@/utils/search/params";
import { parseRoadmapFiltersFromRecord } from "@/utils/roadmap/url";
import { boardSlugsForSearch } from "@featul/api/post/search";

export const revalidate = 30;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return createPageMetadata({
    title: "Roadmap",
    description: "Workspace roadmap",
    path: `/workspaces/${slug}/roadmap`,
    indexable: false,
  });
}

export default async function RoadmapPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = (await resolveSearchParams(searchParams)) ?? {};
  const filters = parseRoadmapFiltersFromRecord(sp);
  const boardSlugs = boardSlugsForSearch(filters.search, filters.board);

  const classic = (await getDashboardDesign()) === "classic";
  // The roadmap is a table now; only the classic dashboard keeps the board.
  // A refresh with a request open in the side peek loads it alongside the table.
  const { peek: rawPeek, ...listParams } = sp;
  const peekSlug = !classic && typeof rawPeek === "string" && rawPeek ? rawPeek : null;

  const [session, rows, peekData] = await Promise.all([
    getServerSession(),
    getWorkspacePosts(slug, {
      limit: 5000,
      search: filters.search || undefined,
      boardSlugs: boardSlugs.length ? boardSlugs : undefined,
      tagSlugs: filters.tag.length ? filters.tag : undefined,
    }),
    peekSlug
      ? loadRequestDetailPageData({ workspaceSlug: slug, postSlug: peekSlug, searchParams: listParams }).catch(
          () => null,
        )
      : null,
  ]);
  const items = rows.map(toRequestItemData);

  if (!classic) {
    return (
      <section data-roadmap-table className="-mx-4 space-y-3 sm:-mx-8 lg:-mx-12 xl:-mx-16">
        <RoadmapTable
          workspaceSlug={slug}
          items={items}
          initialPeek={peekSlug && peekData ? { slug: peekSlug, data: peekData } : undefined}
        />
      </section>
    );
  }

  const initialCollapsedByStatus = readInitialCollapsedByStatus(slug);

  return (
    <section data-roadmap className="-mx-4 flex min-h-0 flex-1 flex-col overflow-hidden bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <RoadmapBoard
        workspaceSlug={slug}
        items={items}
        currentUser={
          session?.user
            ? { name: session.user.name, image: session.user.image }
            : undefined
        }
        initialCollapsedByStatus={await initialCollapsedByStatus}
      />
    </section>
  );
}
