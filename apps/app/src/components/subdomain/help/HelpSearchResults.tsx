import type { HelpSearchPageData } from "@featul/api/help/rank";
import { cn } from "@featul/ui/lib/utils";
import { ArticleIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { HelpSearchPageEmpty } from "../ghosts";
import { HelpCantFind } from "./HelpCantFind";
import { HelpSearch } from "./HelpSearch";
import { HelpSearchAnswer } from "./HelpSearchAnswer";
import { HelpShell } from "./HelpSidebar";
import { HelpArticleLink, HelpPeekChip } from "./HelpArticleLink";

const line = "border-[#EFEFED] dark:border-white/[0.08]";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * The help search results page (Paper "Portal · Help search results", option 2): the query as
 * the title, the ask box holding it, an AI answer in a blue folder card when the plan has Ask AI,
 * every matching article best first, then "Still stuck?" with the board.
 */
export function HelpSearchResults({ data, slug }: { data: HelpSearchPageData; slug: string }) {
  const { workspace, query, articles, tree } = data;
  const collections = new Set(articles.map((a) => a.collectionName).filter(Boolean)).size;
  // Ask AI answers only from matching articles, so with none there is nothing to answer from.
  const asks = workspace.askAi && query.length >= 3;
  const answers = asks && articles.length > 0;
  return (
    <HelpShell slug={slug} askAi={workspace.askAi} tree={tree} search={false}>
      <header className="relative z-10">
        <h1 className={cn("m-0 break-words text-[26px] font-bold leading-8 tracking-[-0.02em] sm:text-[32px] sm:leading-10", notion.text)}>
          {query ? `Results for “${query}”` : "Search the help center"}
        </h1>
        {query ? (
          <p className={cn("m-0 mt-2.5 text-base leading-6", notion.label)}>
            {articles.length === 0
              ? "No articles match yet."
              : collections > 1
                ? `${plural(articles.length, "article")} in ${collections} collections`
                : plural(articles.length, "article")}
          </p>
        ) : null}
        {/* A new query starts the box fresh. */}
        <HelpSearch key={query} slug={slug} className="mt-6" askAi={workspace.askAi} initialQuery={query} />
      </header>

      {answers ? <HelpSearchAnswer key={query} slug={slug} query={query} className="mt-7" /> : null}

      {articles.length > 0 ? (
        <section aria-labelledby="help-search-articles" className="mt-8">
          <div className="mb-1.5 flex items-baseline justify-between gap-4">
            <h2 id="help-search-articles" className={cn("m-0 text-[15px] font-semibold leading-5", notion.text)}>
              {plural(articles.length, "article")}
            </h2>
            <p className={cn("m-0 text-[13px] leading-[18px]", notion.faint)}>Best match</p>
          </div>
          <ul className="m-0 flex list-none flex-col p-0">
            {articles.map((a) => (
              <li key={a.id} className={cn("border-b", line)}>
                <HelpArticleLink
                  slug={a.slug}
                  className={cn(
                    "-mx-1.5 my-px flex min-w-0 items-start gap-2.5 rounded-[6px] px-1.5 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    notion.hover,
                  )}
                >
                  <ArticleIcon aria-hidden className={cn("mt-0.5 size-4 shrink-0", notion.icon)} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm font-medium leading-5", notion.text)}>{a.title}</span>
                    {a.summary ? (
                      <span className={cn("mt-0.5 line-clamp-2 text-[13px] leading-[18px] sm:line-clamp-1", notion.label)}>{a.summary}</span>
                    ) : null}
                  </span>
                  <HelpPeekChip />
                  {a.collectionName ? (
                    <span className={cn("shrink-0 text-[13px] leading-5 max-sm:hidden", notion.faint)}>{a.collectionName}</span>
                  ) : null}
                </HelpArticleLink>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <HelpSearchPageEmpty query={query} className="mt-8" />
      )}

      <HelpCantFind slug={slug} askAi={workspace.askAi} boardOnly={asks} source="the help center" className="mt-12 max-md:mt-9" />
    </HelpShell>
  );
}
