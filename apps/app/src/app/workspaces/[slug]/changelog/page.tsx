import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createPageMetadata } from "@/lib/seo";
import { readInitialSelectionState } from "@/lib/selection/server";
import {
  parsePositiveIntSearchParam,
  resolveSearchParams,
} from "@/utils/search/params";
import { getChangelogListData, getChangelogPeekData } from "./data";
import { ChangelogList } from "@/components/changelog/ChangelogList";
import ChangelogTable from "@/components/changelog/notion/ChangelogTable";
import RequestPagination from "@/components/requests/RequestPagination";
import { QuerySeed } from "@/components/global/QuerySeed";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { parseChangelogView } from "@/lib/changelog/view";

export const revalidate = 0;
const PAGE_SIZE = 20;

export const metadata = createPageMetadata({
  title: "Changelog",
  description: "Manage changelog entries",
});

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<SearchParams>;
};

export default async function ChangelogListPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const sp = (await resolveSearchParams(searchParams)) ?? {};
  const page = parsePositiveIntSearchParam(sp.page);
  const pageSize = PAGE_SIZE;
  const offset = (page - 1) * pageSize;

  const isClassic = (await getDashboardDesign()) === "classic";
  // A refresh with the side peek open loads its entry with the page.
  const peekId = !isClassic && typeof sp.peek === "string" ? sp.peek : null;
  const [data, peek] = await Promise.all([
    getChangelogListData(slug, {
      limit: pageSize,
      offset,
      grouped: isClassic ? undefined : parseChangelogView(sp),
    }),
    // On failure the panel asks again itself and says what went wrong.
    peekId ? getChangelogPeekData(slug, peekId).catch(() => null) : null,
  ]);
  if (!data) return notFound();

  const listKey = `changelog-${slug}`;
  const cookieStore = await cookies();
  const { initialIsSelecting, initialSelectedIds } = readInitialSelectionState(
    cookieStore,
    listKey,
  );

  const { entries } = data;

  return (
    <section className="-mx-4 space-y-3 bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16">
      {isClassic ? (
        <ChangelogList
          items={entries}
          workspaceSlug={slug}
          initialTotalCount={data.total}
          initialIsSelecting={initialIsSelecting}
          initialSelectedIds={initialSelectedIds}
        />
      ) : (
        <>
          {peek?.linked.length ? (
            <QuerySeed
              entries={[
                {
                  queryKey: ["changelog-linked", slug, peek.entry.relatedPostIds],
                  data: peek.linked,
                },
              ]}
            />
          ) : null}
          <ChangelogTable
          items={entries}
          workspaceSlug={slug}
          groupCounts={data.groupCounts}
          availableTags={data.availableTags}
          initialTotalCount={data.total}
          initialIsSelecting={initialIsSelecting}
          initialSelectedIds={initialSelectedIds}
            initialPeek={
              peek
                ? { entry: peek.entry, availableTags: peek.availableTags }
                : undefined
            }
          />
        </>
      )}
      <div className="px-4 sm:px-6">
        <RequestPagination
          workspaceSlug={slug}
          page={page}
          pageSize={pageSize}
          totalCount={data.total}
          variant="changelog"
        />
      </div>
    </section>
  );
}
