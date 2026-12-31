import Link from "next/link";
import type { HelpHomeData } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { HelpAskButton } from "./HelpAskButton";
import { HelpSearch } from "./HelpSearch";
import { HelpArticleRows, HelpCollectionChips, HelpShell } from "./HelpSidebar";
import { helpCollectionHref, helpCoverTint, helpIconColor } from "./content";

/**
 * The help center's first page, as a Notion docs page: the collections in the sidebar, a title
 * and the ask box, then a gallery with a card for each collection.
 */
export function HelpCenterHome({ data, slug }: { data: HelpHomeData; slug: string }) {
  const { workspace, collections, popular, uncategorized } = data;
  return (
    <HelpShell slug={slug} askAi={workspace.askAi} tree={data}>
      <header className="relative z-10">
        <h1 className={cn("m-0 text-[32px] font-bold leading-10 tracking-[-0.02em] sm:text-[40px] sm:leading-[48px]", notion.text)}>
          Help center
        </h1>
        <p className={cn("m-0 mt-1.5 text-base leading-6", notion.label)}>Guides and answers from the {workspace.name} team.</p>
        <HelpSearch slug={slug} className="mt-6" askAi={workspace.askAi} />
      </header>

      <HelpCollectionChips collections={collections} className="mt-4" />

      {collections.length > 0 ? (
        <ul aria-label="Collections" className="m-0 mt-8 grid list-none grid-cols-1 gap-x-5 gap-y-7 p-0 sm:grid-cols-2">
          {collections.map((c) => (
            <li key={c.id} className="min-w-0">
              <CollectionCard collection={c} />
            </li>
          ))}
        </ul>
      ) : null}

      <HelpArticleRows articles={popular} label="Popular articles" className="mt-12" />
      <HelpArticleRows articles={uncategorized} label="More articles" className="mt-10" />

      <p className={cn("m-0 mt-12 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", notion.faint)}>
        Can&apos;t find what you need?
        <HelpAskButton />
      </p>
    </HelpShell>
  );
}

/** A Notion gallery card: a tinted cover with the collection's icon on a white tile, then its words. */
function CollectionCard({ collection: c }: { collection: HelpHomeData["collections"][number] }) {
  const color = helpIconColor(c.icon);
  return (
    <Link href={helpCollectionHref(c.slug)} className="group block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
      <span
        className={cn(
          "relative flex h-24 items-center justify-center overflow-hidden rounded-[8px] sm:h-[150px]",
          "after:absolute after:inset-0 after:bg-[#37352F]/0 after:transition-colors group-hover:after:bg-[#37352F]/[0.03] dark:group-hover:after:bg-white/[0.03]",
          helpCoverTint[color],
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-[11px] sm:size-16 sm:rounded-[14px] bg-white shadow-[0_1px_2px_rgba(15,15,15,0.06),0_0_0_1px_rgba(15,15,15,0.04)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
          <HelpCollectionIcon icon={c.icon} className={cn("size-6 sm:size-7", notionIcon[color])} />
        </span>
      </span>
      <span className={cn("mt-3 block text-[15px] font-semibold leading-5", notion.text)}>{c.name}</span>
      {c.description ? (
        <span className={cn("mt-1 line-clamp-2 block text-sm leading-[21px]", notion.label)}>{c.description}</span>
      ) : null}
      <span className={cn("mt-1 block text-sm tabular-nums leading-5", notion.faint)}>
        {c.articleCount} {c.articleCount === 1 ? "article" : "articles"}
      </span>
    </Link>
  );
}
