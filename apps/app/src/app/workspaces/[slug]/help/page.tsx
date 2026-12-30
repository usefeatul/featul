import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createPageMetadata } from "@/lib/seo";
import { HelpCenterList } from "@/components/help/HelpCenterList";
import { HelpImportDialog } from "@/components/help/HelpImport";
import ArticlesTable from "@/components/help/notion/ArticlesTable";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { readInitialSelectionState } from "@/lib/selection/server";
import { getHelpArticleRecord, getHelpTreeData } from "./data";

export const revalidate = 0;

export const metadata = createPageMetadata({
  title: "Help Center",
  description: "Manage help center collections and articles",
});

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ peek?: string | string[] }>;
};

export default async function HelpCenterPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const tree = await getHelpTreeData(slug);
  if (!tree) return notFound();
  const { initialIsSelecting, initialSelectedIds } = readInitialSelectionState(
    await cookies(),
    `help-${slug}`,
  );

  if ((await getDashboardDesign()) !== "classic") {
    const peek = (await searchParams)?.peek;
    return (
      <section className="-mx-4 flex flex-1 flex-col bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16">
        <ArticlesTable
          workspaceSlug={slug}
          initialTree={tree}
          initialIsSelecting={initialIsSelecting}
          initialSelectedIds={initialSelectedIds}
          initialRecord={typeof peek === "string" ? ((await getHelpArticleRecord(slug, peek)) ?? undefined) : undefined}
        />
        <HelpImportDialog workspaceSlug={slug} />
      </section>
    );
  }

  return (
    <section className="-mx-4 flex flex-1 flex-col bg-background pt-2 sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <HelpCenterList
        workspaceSlug={slug}
        initialTree={tree}
        initialIsSelecting={initialIsSelecting}
        initialSelectedIds={initialSelectedIds}
      />
      <HelpImportDialog workspaceSlug={slug} />
    </section>
  );
}
