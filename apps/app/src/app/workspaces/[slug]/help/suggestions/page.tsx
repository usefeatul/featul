import { createPageMetadata } from "@/lib/seo";
import { HelpSuggestions } from "@/components/help/HelpInsights";

export const metadata = createPageMetadata({
  title: "Article Suggestions",
  description: "Shipped work that still needs a help article",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return (
    <section className="-mx-4 flex flex-1 flex-col bg-background pt-2 sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <HelpSuggestions workspaceSlug={slug} />
    </section>
  );
}
