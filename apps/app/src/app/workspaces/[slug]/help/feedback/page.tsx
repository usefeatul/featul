import { createPageMetadata } from "@/lib/seo";
import Feedback from "@/components/help/insights/Feedback";
import { QuerySeed } from "@/components/global/QuerySeed";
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
  const entries = await seedReaderFeedback(slug, typeof peek === "string" ? peek : undefined);
  return (
    <section
      className="-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16"
    >
      <QuerySeed entries={entries} />
      <Feedback workspaceSlug={slug} />
    </section>
  );
}
