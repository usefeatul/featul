import Link from "next/link";
import type { HelpHomeData } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { ArticleIcon, ChevronRightIcon } from "@/components/global/icons";
import { HelpCantFind } from "./HelpCantFind";
import { HelpGallery } from "./HelpGallery";
import { HelpSearch } from "./HelpSearch";
import { HelpHomeEmpty } from "../ghosts";
import { HelpArticleRows, HelpShell } from "./HelpSidebar";
import { HelpArticleLink, HelpPeekChip } from "./HelpArticleLink";
import { helpCollectionHref, helpCoverTint, helpIconColor } from "./content";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const datedYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const line = "border-[#EFEFED] dark:border-white/[0.08]";

/** "Dec 30" within the last ten months, where the day can't be mistaken; "Dec 30, 2025" before. */
function formatDay(value: Date | string) {
  const date = new Date(value);
  const recent = Date.now() - date.getTime() < 300 * 24 * 60 * 60 * 1000;
  return (recent ? shortDate : datedYear).format(date);
}

/**
 * The help center's first page (Paper "Portal · Help center home", option 3): the collections in
 * the sidebar, a title, a line about the help center and the ask box, then a Notion gallery of
 * collections, the recently updated articles, and the blue "Can't find what you need?" card.
 * Phones get a compact list of topics instead of the gallery, so every collection fits on screen.
 */
export function HelpCenterHome({ data, slug }: { data: HelpHomeData; slug: string }) {
  const { workspace, collections, recent, uncategorized, collectionUpdatedAt } = data;
  const empty = collections.length === 0 && uncategorized.length === 0;
  const articleTotal = collections.reduce((n, c) => n + c.articleCount, 0) + uncategorized.length;
  return (
    <HelpShell slug={slug} askAi={workspace.askAi} tree={data} search={false}>
      <header className="relative z-10">
        {/* On phones the folder tab already names the page. */}
        <h1 className={cn("m-0 text-[32px] font-bold leading-10 tracking-[-0.025em] max-md:sr-only sm:text-[40px] sm:leading-[48px]", notion.text)}>
          Help center
        </h1>
        <p className={cn("m-0 mt-2.5 text-base leading-6 max-md:hidden", notion.label)}>
          Guides and answers for {workspace.name}, written by the team.
        </p>
        <HelpSearch slug={slug} className="mt-6 max-md:mt-0" askAi={workspace.askAi} />
      </header>

      {collections.length > 0 ? <TopicRows collections={collections} /> : null}

      {collections.length > 0 ? (
        <HelpGallery
          articleTotal={articleTotal}
          items={collections.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description,
            icon: c.icon,
            articleCount: c.articleCount,
            updated: collectionUpdatedAt[c.id] ? formatDay(collectionUpdatedAt[c.id]!) : null,
          }))}
        />
      ) : null}

      <RecentlyUpdated articles={recent} />
      {/* Desktop lists these under "More articles" in the sidebar. */}
      <HelpArticleRows articles={uncategorized} label="More articles" className="mt-7 md:hidden" />

      {empty ? (
        <HelpHomeEmpty feedbackHref="/" />
      ) : (
        <HelpCantFind slug={slug} askAi={workspace.askAi} source="the help center" className="mt-12 max-md:mt-9" />
      )}
    </HelpShell>
  );
}

/** The newest changes, one line each: a page icon, the title and the day it changed. */
function RecentlyUpdated({ articles }: { articles: HelpHomeData["recent"] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="help-recent" className="mt-8 max-md:mt-7">
      <h2 id="help-recent" className={cn("m-0 mb-1.5 text-[15px] font-semibold leading-5", notion.text)}>
        Recently updated
      </h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {articles.map((a) => (
          <li key={a.id} className={cn("border-b", line)}>
            <HelpArticleLink
              slug={a.slug}
              className={cn(
                "-mx-1.5 my-px flex h-9 min-w-0 items-center gap-2.5 rounded-[6px] px-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                notion.hover,
              )}
            >
              <ArticleIcon aria-hidden className={cn("size-4 shrink-0", notion.icon)} />
              <span className={cn("min-w-0 flex-1 truncate text-sm font-medium leading-5", notion.text)}>{a.title}</span>
              <HelpPeekChip />
              <time dateTime={new Date(a.updatedAt).toISOString()} className={cn("shrink-0 text-[13px] tabular-nums leading-[18px]", notion.faint)}>
                {formatDay(a.updatedAt)}
              </time>
            </HelpArticleLink>
          </li>
        ))}
      </ul>
    </section>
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
