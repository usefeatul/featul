import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { getWorkspacePosts } from "@/lib/workspace";
import { toRequestItemData } from "@/lib/request/item";
import RoadmapTable from "@/components/roadmap/RoadmapTable";
import { loadRequestDetailPageData } from "../requests/[post]/data";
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

  // A refresh with a request open in the side peek loads it alongside the table.
  const { peek: rawPeek, ...listParams } = sp;
  const peekSlug = typeof rawPeek === "string" && rawPeek ? rawPeek : null;

  const [rows, peekData] = await Promise.all([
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
