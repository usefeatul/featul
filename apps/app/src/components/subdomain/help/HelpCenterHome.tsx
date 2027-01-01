import Link from "next/link";
import type { HelpHomeData } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { ChevronRightIcon } from "@/components/global/icons";
import { HelpAskButton } from "./HelpAskButton";
import { HelpSearch } from "./HelpSearch";
import { HelpHomeEmpty } from "../ghosts";
import { HelpArticleRows, HelpShell } from "./HelpSidebar";
import { helpCollectionHref, helpCoverTint, helpIconColor } from "./content";

/**
 * The help center's first page, as a Notion docs page: the collections in the sidebar, a title
 * and the ask box, then a gallery with a card for each collection. Phones get a compact list of
 * topics instead, so every collection fits on one screen.
 */
export function HelpCenterHome({ data, slug }: { data: HelpHomeData; slug: string }) {
  const { workspace, collections, popular, uncategorized } = data;
  const empty = collections.length === 0 && popular.length === 0 && uncategorized.length === 0;
  return (
    <HelpShell slug={slug} askAi={workspace.askAi} tree={data}>
      <header className="relative z-10">
        {/* On phones the folder tab already names the page. */}
        <h1 className={cn("m-0 text-[32px] font-bold leading-10 tracking-[-0.02em] max-md:sr-only sm:text-[40px] sm:leading-[48px]", notion.text)}>
          Help center
        </h1>
        <HelpSearch slug={slug} className="mt-6 max-md:mt-0" askAi={workspace.askAi} />
      </header>

      {collections.length > 0 ? <TopicRows collections={collections} /> : null}

      {collections.length > 0 ? (
        <ul aria-label="Collections" className="m-0 mt-8 grid list-none grid-cols-1 gap-x-5 gap-y-7 p-0 max-md:hidden sm:grid-cols-2">
          {collections.map((c) => (
            <li key={c.id} className="min-w-0">
              <CollectionCard collection={c} />
            </li>
          ))}
        </ul>
      ) : null}

      <HelpArticleRows articles={popular} label="Popular articles" className="mt-12 max-md:mt-7" />
      <HelpArticleRows articles={uncategorized} label="More articles" className="mt-10 max-md:mt-7" />

      {empty ? (
        <HelpHomeEmpty feedbackHref="/" />
      ) : (
        <p className={cn("m-0 mt-12 max-md:mt-9 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", notion.faint)}>
          Can&apos;t find what you need?
          <HelpAskButton />
        </p>
      )}
    </HelpShell>
  );
}

/** Phones: one row per collection, with a tinted icon tile, its name and how many articles it holds. */
function TopicRows({ collections }: { collections: HelpHomeData["collections"] }) {
  return (
    <section aria-label="Topics" className="mt-6 md:hidden">
      <h2 className={cn("m-0 mb-1 text-sm font-medium leading-6", notion.label)}>Topics</h2>
      <ul className="m-0 -mx-2 flex list-none flex-col p-0">
        {collections.map((c) => {
          const color = helpIconColor(c.icon);
          return (
            <li key={c.id}>
              <Link
                href={helpCollectionHref(c.slug)}
                className={cn(
                  "flex h-12 min-w-0 items-center gap-3 rounded-[8px] px-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  notion.hover,
                )}
              >
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px]", helpCoverTint[color])}>
                  <HelpCollectionIcon icon={c.icon} className={cn("size-[17px]", notionIcon[color])} />
                </span>
                <span className={cn("min-w-0 flex-1 truncate text-[15px] font-medium leading-5", notion.text)}>{c.name}</span>
                <span className={cn("shrink-0 text-[13px] tabular-nums leading-5", notion.faint)}>
                  {c.articleCount}
                  <span className="sr-only"> {c.articleCount === 1 ? "article" : "articles"}</span>
                </span>
                <ChevronRightIcon aria-hidden className={cn("size-4 shrink-0", notion.placeholder)} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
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
