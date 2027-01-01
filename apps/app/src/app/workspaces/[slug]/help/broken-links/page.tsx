import { createPageMetadata } from "@/lib/seo";
import BrokenLinks from "@/components/help/insights/BrokenLinks";
import { QuerySeed } from "@/components/global/QuerySeed";
import { seedBrokenLinks } from "@/lib/help/server";

export const metadata = createPageMetadata({
  title: "Broken Links",
  description: "Links in your help articles that no longer work",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const entries = await seedBrokenLinks(slug);
  return (
    <section
      className="-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16"
    >
      <QuerySeed entries={entries} />
      <BrokenLinks workspaceSlug={slug} />
    </section>
  );
}
