import type { HelpCollectionPageData } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { HelpCollectionIcon } from "@/components/help/icons";
import { ArticleIcon } from "@/components/global/icons";
import { CalendarPropIcon, PersonPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionIcon } from "@/components/requests/page/notion";
import { HelpCantFind } from "./HelpCantFind";
import { HelpAuthors, HelpProp } from "./HelpProps";
import { HelpSearch } from "./HelpSearch";
import { HelpCollectionChips, HelpShell } from "./HelpSidebar";
import { HelpArticleLink, HelpPeekChip } from "./HelpArticleLink";
import { helpIconColor } from "./content";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const line = "border-[#EFEFED] dark:border-white/[0.08]";

/**
 * A collection as a Notion database page (Paper "Portal · Help collection page", option 1): its
 * icon, title and description, properties, then its articles as a table with read time and
 * last update, ending with a way to ask.
 */
export function HelpCollectionView({ data, slug }: { data: HelpCollectionPageData; slug: string }) {
  const { collection, articles, writers, updatedAt, tree } = data;
  const count = `${articles.length} ${articles.length === 1 ? "article" : "articles"}`;

  return (
    <HelpShell slug={slug} askAi={data.workspace.askAi} tree={tree} currentCollectionId={collection.id}>
      <div className="max-w-[48rem]">
        <header>
          <HelpCollectionIcon icon={collection.icon} className={cn("size-10", notionIcon[helpIconColor(collection.icon)])} />
          <h1 className={cn("m-0 mt-3 text-[30px] font-bold leading-9 tracking-[-0.02em] sm:text-[40px] sm:leading-[48px]", notion.text)}>
            {collection.name}
          </h1>
          {collection.description ? (
            <p className={cn("m-0 mt-2 text-base leading-6", notion.label)}>{collection.description}</p>
          ) : null}
        </header>

        <dl aria-label="Properties" className="m-0 mt-4 flex flex-col">
          <HelpProp icon={<ArticleIcon />} label="Articles">
            {articles.length}
          </HelpProp>
          {updatedAt ? (
            <HelpProp icon={<CalendarPropIcon />} label="Updated">
              <time dateTime={new Date(updatedAt).toISOString()}>{longDate.format(new Date(updatedAt))}</time>
            </HelpProp>
          ) : null}
          {writers.length > 0 ? (
            <HelpProp icon={<PersonPropIcon />} label="Written by">
              <HelpAuthors authors={writers} />
            </HelpProp>
          ) : null}
        </dl>

        <HelpSearch slug={slug} className="mt-5 md:hidden" size="sm" askAi={data.workspace.askAi} />
        <HelpCollectionChips collections={tree.collections} currentId={collection.id} className="mt-3" />

        {articles.length > 0 ? (
          <div role="table" aria-label={`Articles in ${collection.name}`} className="mt-6 text-sm">
            <div role="rowgroup">
              <div role="row" className={cn("flex h-[34px] items-center border-y", line, notion.faint)}>
                <span role="columnheader" className="flex-1 pl-1.5 text-[13px]">
                  Article
                </span>
                <span role="columnheader" className="hidden w-24 text-[13px] sm:block">
                  Read
                </span>
                <span role="columnheader" className="hidden w-32 text-[13px] sm:block">
                  Updated
                </span>
              </div>
            </div>
            <div role="rowgroup">
              {articles.map((a) => {
                const updated = shortDate.format(new Date(a.updatedAt));
                return (
                  <HelpArticleLink
                    key={a.id}
                    role="row"
                    slug={a.slug}
                    className={cn(
                      "group flex min-h-14 items-center border-b py-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      line,
                      "hover:bg-[#37352F]/[0.03] dark:hover:bg-white/[0.03]",
                    )}
                  >
                    <span role="cell" className="flex min-w-0 flex-1 gap-2.5 pl-1.5 pr-4">
                      <ArticleIcon aria-hidden className={cn("mt-0.5 size-4 shrink-0", notion.icon)} />
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "block font-medium leading-5 underline decoration-transparent underline-offset-[3px] transition-colors group-hover:decoration-[#C9C8C4] dark:group-hover:decoration-white/30",
                            notion.text,
                          )}
                        >
                          {a.title}
                        </span>
                        {a.summary ? (
                          <span className={cn("mt-0.5 line-clamp-2 block text-[13px] leading-[18px] sm:line-clamp-1", notion.label)}>
                            {a.summary}
                          </span>
                        ) : null}
                        {/* Phones have no room for the columns, so they read under the title. */}
                        <span className={cn("mt-1 block text-xs leading-4 tabular-nums sm:hidden", notion.faint)}>
                          {a.minutes} min · {updated}
                        </span>
                      </span>
                      <HelpPeekChip />
                    </span>
                    <span role="cell" className={cn("hidden w-24 text-[13px] tabular-nums sm:block", notion.label)}>
                      {a.minutes} min
                    </span>
                    <span role="cell" className={cn("hidden w-32 text-[13px] tabular-nums sm:block", notion.label)}>
                      {updated}
                    </span>
                  </HelpArticleLink>
                );
              })}
            </div>
            <p className={cn("m-0 px-1.5 py-2.5 text-[13px] leading-[18px]", notion.faint)}>{count}</p>
          </div>
        ) : null}

        <HelpCantFind slug={slug} askAi={data.workspace.askAi} className="mt-10" />
      </div>
    </HelpShell>
  );
}
