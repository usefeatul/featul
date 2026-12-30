import { createPageMetadata } from "@/lib/seo";
import { HelpSearchGaps } from "@/components/help/HelpInsights";
import SearchGaps from "@/components/help/insights/SearchGaps";
import { QuerySeed } from "@/components/global/QuerySeed";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { seedSearchGaps } from "@/lib/help/server";

export const metadata = createPageMetadata({
  title: "Search Gaps",
  description: "Searches that found no help article",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [design, entries] = await Promise.all([getDashboardDesign(), seedSearchGaps(slug)]);
  const classic = design === "classic";
  return (
    <section
      className={`-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16 ${classic ? "pt-2" : ""}`}
    >
      <QuerySeed entries={entries} />
      {classic ? <HelpSearchGaps workspaceSlug={slug} /> : <SearchGaps workspaceSlug={slug} />}
    </section>
  );
}
