import { createPageMetadata } from "@/lib/seo";
import { HelpSuggestions } from "@/components/help/HelpInsights";
import Suggestions from "@/components/help/insights/Suggestions";
import { QuerySeed } from "@/components/global/QuerySeed";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { seedSuggestions } from "@/lib/help/server";

export const metadata = createPageMetadata({
  title: "Article Suggestions",
  description: "Shipped work that still needs a help article",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [design, entries] = await Promise.all([getDashboardDesign(), seedSuggestions(slug)]);
  const classic = design === "classic";
  return (
    <section
      className={`-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16 ${classic ? "pt-2" : ""}`}
    >
      <QuerySeed entries={entries} />
      {classic ? <HelpSuggestions workspaceSlug={slug} /> : <Suggestions workspaceSlug={slug} />}
    </section>
  );
}
