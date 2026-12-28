import { createPageMetadata } from "@/lib/seo";
import { HelpBrokenLinks } from "@/components/help/HelpInsights";

export const metadata = createPageMetadata({
  title: "Broken Links",
  description: "Links in your help articles that no longer work",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return (
    <section className="-mx-4 flex flex-1 flex-col bg-background pt-2 sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <HelpBrokenLinks workspaceSlug={slug} />
    </section>
  );
}
