import Link from "next/link";
import type { JSONContent } from "@tiptap/core";
import type { HelpArticlePageData } from "@featul/api/help/queries";
import { helpLocale } from "@featul/api/help/locales";
import { cn } from "@featul/ui/lib/utils";
import { DocsIcon, LanguagesIcon } from "@/components/global/icons";
import { PeekDivider } from "@/components/global/peek/blocks";
import { CalendarPropIcon, PersonPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import { HelpArticleBody } from "./HelpArticleBody";
import { HelpCopyPage } from "./HelpCopyPage";
import { HelpFeedback } from "./HelpFeedback";
import { HelpLanguageMenu } from "./HelpLanguageMenu";
import { HelpMobileArticleNav, HelpShell } from "./HelpSidebar";
import { HelpToc } from "./HelpToc";
import { HelpAuthors as Authors, HelpProp as Prop } from "./HelpProps";
import { extractHeadings, helpArticleHref, helpArticleMarkdownHref, helpCollectionHref, helpIconColor, readingMinutes } from "./content";

/**
 * An article as a full Notion page: the collections on the left, then the title, its
 * properties and the text, ending with "Was this helpful?" and the way to ask; the outline
 * sits on the right.
 */
export function HelpArticleView({ data, slug }: { data: HelpArticlePageData; slug: string }) {
  const { article, collection, siblings, tree, previous, next } = data;
  const content = article.content as JSONContent;
  const headings = extractHeadings(content);
  // Only the article's own words take its language; the page around it stays in English.
  const language = { lang: article.locale, dir: helpLocale(article.locale)?.rtl ? ("rtl" as const) : undefined };
  const updatedAt = article.updatedAt ? new Date(article.updatedAt) : null;
  const updated = updatedAt && !Number.isNaN(updatedAt.getTime()) ? longDate.format(updatedAt) : null;
  const minutes = readingMinutes(content);

  // The right column only holds the outline (empty without headings, so every article sits alike).
  const aside = <HelpToc headings={headings} />;

  return (
    <HelpShell
      slug={slug}
      askAi={data.workspace.askAi}
      tree={tree}
      currentCollectionId={article.collectionId}
      activeArticleId={article.id}
      aside={aside}
    >
      <article className="max-w-[42rem]">
        <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:gap-4">
          <h1
            {...language}
            className={cn("m-0 min-w-0 flex-1 text-[30px] font-bold leading-9 tracking-[-0.02em] wrap-break-word sm:text-[36px] sm:leading-[44px]", notion.text)}
          >
            {article.title}
          </h1>
          {/* Copy it as Markdown, or open it in an AI chat. */}
          <HelpCopyPage markdownHref={helpArticleMarkdownHref(article.addresses[article.locale] ?? article.slug, article.locale)} className="sm:mt-1.5" />
        </div>

        <dl aria-label="Properties" className="m-0 mt-5 flex flex-col">
          {collection ? (
            <Prop icon={<DocsIcon />} label="Collection">
              <Link
                href={helpCollectionHref(collection.slug)}
                className={cn(
                  "inline-flex h-[22px] max-w-full items-center rounded-[4px] px-[7px] text-[13px] leading-4 transition-opacity hover:opacity-80",
                  notionChip[helpIconColor(collection.icon)].chip,
                )}
              >
                <span className="truncate">{collection.name}</span>
              </Link>
            </Prop>
          ) : null}
          <Prop icon={<CalendarPropIcon />} label="Updated">
            {[updated, `${minutes} min read`].filter(Boolean).join(" · ")}
          </Prop>
          {article.authors.length > 0 ? (
            <Prop icon={<PersonPropIcon />} label="Written by">
              <Authors authors={article.authors} />
            </Prop>
          ) : null}
          {article.locales.length > 1 ? (
            <Prop icon={<LanguagesIcon />} label="Language">
              <HelpLanguageMenu
                articleSlug={article.slug}
                addresses={article.addresses}
                locale={article.locale}
                locales={article.locales}
              />
            </Prop>
          ) : null}
        </dl>

        <HelpMobileArticleNav headings={headings} collection={collection} siblings={siblings} activeArticleId={article.id} />

        <PeekDivider className="mb-6 mt-4" />
        <div {...language}>
          {article.summary ? <p className={cn("m-0 mb-5 text-base leading-[26px]", notion.text)}>{article.summary}</p> : null}
          <HelpArticleBody content={content} headings={headings} />
        </div>

        <HelpFeedback slug={slug} articleId={article.id} className="mt-12" />

        {previous || next ? (
          <nav aria-label="More in this collection" className="mt-3.5 grid gap-2 sm:grid-cols-2">
            {previous ? <StepLink article={previous} direction="previous" /> : null}
            {next ? <StepLink article={next} direction="next" /> : null}
          </nav>
        ) : null}
      </article>
    </HelpShell>
  );
}

/** Previous or next in the collection, as a quiet Notion block link. */
function StepLink({ article, direction }: { article: { slug: string; title: string }; direction: "previous" | "next" }) {
  const isNext = direction === "next";
  return (
    <Link
      href={helpArticleHref(article.slug)}
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-[6px] px-3 py-2.5 transition-colors",
        "bg-[#37352F]/[0.03] dark:bg-white/[0.035]",
        notion.hover,
        isNext && "items-end text-right sm:col-start-2",
      )}
    >
      <span className={cn("text-xs leading-4", notion.faint)}>{isNext ? "Next" : "Previous"}</span>
      <span className={cn("max-w-full truncate text-sm font-medium leading-5", notion.text)}>{article.title}</span>
    </Link>
  );
}
