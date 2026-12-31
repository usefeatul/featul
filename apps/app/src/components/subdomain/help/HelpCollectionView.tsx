import type { HelpCollectionPageData } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { PeekDivider } from "@/components/global/peek/blocks";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { HelpAskButton } from "./HelpAskButton";
import { HelpSearch } from "./HelpSearch";
import { HelpArticleRows, HelpBreadcrumbs, HelpCollectionChips, HelpShell } from "./HelpSidebar";
import { helpIconColor } from "./content";

/** A collection, as a Notion page: its coloured icon, title and description, then its articles. */
export function HelpCollectionView({ data, slug }: { data: HelpCollectionPageData; slug: string }) {
  const { collection, articles, tree } = data;
  return (
    <HelpShell slug={slug} askAi={data.workspace.askAi} tree={tree} currentCollectionId={collection.id}>
      <div className="max-w-[46rem]">
        <HelpBreadcrumbs items={[{ label: "Help", href: "/help" }, { label: collection.name }]} />
        <header className="mt-7">
          <HelpCollectionIcon icon={collection.icon} className={cn("size-10", notionIcon[helpIconColor(collection.icon)])} />
          <h1 className={cn("m-0 mt-3 text-[30px] font-bold leading-9 tracking-[-0.02em] sm:text-[36px] sm:leading-[44px]", notion.text)}>
            {collection.name}
          </h1>
          {collection.description ? (
            <p className={cn("m-0 mt-2 text-base leading-6", notion.label)}>{collection.description}</p>
          ) : null}
          <p className={cn("m-0 mt-2 text-sm tabular-nums", notion.faint)}>
            {collection.articleCount} {collection.articleCount === 1 ? "article" : "articles"}
          </p>
        </header>

        <HelpSearch slug={slug} className="mt-5 md:hidden" size="sm" askAi={data.workspace.askAi} />
        <HelpCollectionChips collections={tree.collections} currentId={collection.id} className="mt-3" />

        <PeekDivider className="my-5" />
        <HelpArticleRows articles={articles} />

        <p className={cn("m-0 mt-12 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", notion.faint)}>
          Can&apos;t find what you need?
          <HelpAskButton />
        </p>
      </div>
    </HelpShell>
  );
}
