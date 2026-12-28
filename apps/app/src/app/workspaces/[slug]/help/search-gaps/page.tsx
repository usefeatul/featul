import { createPageMetadata } from "@/lib/seo";
import { HelpSearchGaps } from "@/components/help/HelpInsights";

export const metadata = createPageMetadata({
  title: "Search Gaps",
  description: "Searches that found no help article",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return (
    <section className="-mx-4 flex flex-1 flex-col bg-background pt-2 sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <HelpSearchGaps workspaceSlug={slug} />
    </section>
  );
}
