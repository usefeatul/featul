import { createPageMetadata } from "@/lib/seo";
import { HelpReaderVotes } from "@/components/help/HelpInsights";
import Feedback from "@/components/help/insights/Feedback";
import { QuerySeed } from "@/components/global/QuerySeed";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { seedReaderFeedback } from "@/lib/help/server";

export const metadata = createPageMetadata({
  title: "Article Feedback",
  description: "How readers rated your help articles",
});

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ peek?: string | string[] }>;
};

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const peek = (await searchParams)?.peek;
  const [design, entries] = await Promise.all([getDashboardDesign(), seedReaderFeedback(slug, typeof peek === "string" ? peek : undefined)]);
  const classic = design === "classic";
  return (
    <section
      className={`-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16 ${classic ? "pt-2" : ""}`}
    >
      <QuerySeed entries={entries} />
      {classic ? <HelpReaderVotes workspaceSlug={slug} /> : <Feedback workspaceSlug={slug} />}
    </section>
  );
}
