import { createPageMetadata } from "@/lib/seo";
import { HelpBrokenLinks } from "@/components/help/HelpInsights";
import BrokenLinks from "@/components/help/insights/BrokenLinks";
import { QuerySeed } from "@/components/global/QuerySeed";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { seedBrokenLinks } from "@/lib/help/server";

export const metadata = createPageMetadata({
  title: "Broken Links",
  description: "Links in your help articles that no longer work",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [design, entries] = await Promise.all([getDashboardDesign(), seedBrokenLinks(slug)]);
  const classic = design === "classic";
  return (
    <section
      className={`-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16 ${classic ? "pt-2" : ""}`}
    >
      <QuerySeed entries={entries} />
      {classic ? <HelpBrokenLinks workspaceSlug={slug} /> : <BrokenLinks workspaceSlug={slug} />}
    </section>
  );
}
