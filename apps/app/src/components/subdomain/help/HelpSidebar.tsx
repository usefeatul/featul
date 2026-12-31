import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import type { HelpArticleLink, HelpCollectionSummary, HelpTree } from "@featul/api/help/queries";
import { ArticleIcon } from "@/components/global/icons";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { PoweredBy } from "../PoweredBy";
import { HelpNavTree } from "./HelpNavTree";
import { HelpSearch } from "./HelpSearch";
import { helpArticleHref, helpCollectionHref, helpIconColor } from "./content";

/**
 * Every help page: the sidebar of collections on the left (search on top), the page in the
 * middle, and on articles a narrow column on the right. Phones lose the sidebar.
 */
export function HelpShell({
  slug,
  askAi,
  tree,
  currentCollectionId,
  activeArticleId,
  aside,
  children,
}: {
  slug: string;
  askAi: boolean;
  tree: HelpTree;
  currentCollectionId?: string | null;
  activeArticleId?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-1 flex-col pt-2 sm:pt-4", notion.font)}>
      <div
        className={cn(
          "grid flex-1 grid-cols-1 gap-10 md:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12",
          aside ? "lg:grid-cols-[15.5rem_minmax(0,1fr)_12rem]" : "lg:grid-cols-[15.5rem_minmax(0,1fr)]",
        )}
      >
        <aside className="hidden md:block">
          <div
            data-help-rail
            className="sticky top-20 -mx-1 max-h-[calc(100dvh-6rem)] space-y-5 overflow-y-auto px-1 pb-6 [scrollbar-width:none]"
          >
            <HelpSearch slug={slug} size="sm" askAi={askAi} />
            <HelpNavTree tree={tree} currentCollectionId={currentCollectionId} activeArticleId={activeArticleId} />
          </div>
        </aside>

        <div className="min-w-0">{children}</div>

        {aside ? (
          <aside className="hidden lg:block">
            <div className="sticky top-20">{aside}</div>
          </aside>
        ) : null}
      </div>
      <PoweredBy className="mt-auto pt-14" />
    </section>
  );
}

export function HelpBreadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className={cn("m-0 flex min-w-0 list-none flex-wrap items-center gap-1.5 p-0 text-sm leading-5", notion.label)}>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
            {i > 0 ? <span aria-hidden className={notion.placeholder}>/</span> : null}
            {item.href ? (
              <Link href={item.href} className="truncate transition-colors hover:text-[#37352F] dark:hover:text-[#D4D4D4]">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={cn("truncate", notion.text)}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Phones only: the collections as a row of chips, in place of the hidden sidebar. */
export function HelpCollectionChips({
  collections,
  currentId,
  className,
}: {
  collections: HelpCollectionSummary[];
  currentId?: string;
  className?: string;
}) {
  if (collections.length === 0) return null;
  return (
    <nav aria-label="Collections" className={cn("md:hidden", className)}>
      <ul className="m-0 -mx-3 flex list-none snap-x scroll-px-3 gap-1.5 overflow-x-auto px-3 pb-1 sm:-mx-4 sm:scroll-px-4 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {collections.map((c) => {
          const active = c.id === currentId;
          return (
            <li key={c.id} className="shrink-0 snap-start">
              <Link
                href={helpCollectionHref(c.slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-sm transition-colors",
                  active
                    ? cn("bg-[#37352F]/[0.08] font-medium dark:bg-white/[0.09]", notion.text)
                    : cn("bg-[#37352F]/[0.04] dark:bg-white/[0.05]", notion.label, notion.hover),
                )}
              >
                <HelpCollectionIcon icon={c.icon} className={cn("size-4", notionIcon[helpIconColor(c.icon)])} />
                {c.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Articles as Notion page rows: a page icon, the title, its summary after it. */
export function HelpArticleRows({
  articles,
  label,
  className,
}: {
  articles: Array<HelpArticleLink & { collectionName?: string | null }>;
  label?: string;
  className?: string;
}) {
  if (articles.length === 0) return null;
  return (
    <section aria-label={label} className={className}>
      {label ? <h2 className={cn("m-0 mb-1 text-sm font-medium leading-6", notion.label)}>{label}</h2> : null}
      <ul className="m-0 -mx-2 flex list-none flex-col p-0">
        {articles.map((a) => (
          <li key={a.id}>
            <Link
              href={helpArticleHref(a.slug)}
              className={cn(
                "flex min-w-0 items-start gap-2.5 rounded-[6px] px-2 py-[7px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                notion.hover,
              )}
            >
              <ArticleIcon aria-hidden className={cn("mt-px size-[18px] shrink-0", notion.icon)} />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[15px] font-medium leading-5", notion.text)}>{a.title}</span>
                {a.summary ? (
                  <span className={cn("mt-0.5 line-clamp-2 block text-sm leading-5 sm:line-clamp-1", notion.label)}>{a.summary}</span>
                ) : null}
              </span>
              {a.collectionName ? (
                <span className={cn("hidden shrink-0 text-[13px] leading-5 sm:block", notion.faint)}>{a.collectionName}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const toggleClass = "group/toggle [&[open]>summary_svg]:rotate-0";
const summaryClass = cn(
  "flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-[6px] px-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden",
  notion.text,
  notion.hover,
);

function ToggleCaret() {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={cn("size-3 shrink-0 -rotate-90 transition-transform", notion.icon)}>
      <path d="M2.5 4 6 8l3.5-4Z" fill="currentColor" />
    </svg>
  );
}

/** Phones and tablets: the outline and the collection's articles, as Notion toggles. */
export function HelpMobileArticleNav({
  headings,
  collection,
  siblings,
  activeArticleId,
}: {
  headings: Array<{ id: string; text: string; level: number }>;
  collection: HelpCollectionSummary | null;
  siblings: HelpArticleLink[];
  activeArticleId: string;
}) {
  const top = headings.length ? Math.min(...headings.map((h) => h.level)) : 0;
  const showSiblings = siblings.length > 1;
  if (headings.length < 2 && !showSiblings) return null;
  const linkClass = cn("flex min-h-9 items-center rounded-[6px] pr-2 text-sm transition-colors", notion.hover);
  return (
    <div className="-mx-1.5 mt-4 lg:hidden">
      {headings.length >= 2 ? (
        <details className={toggleClass}>
          <summary className={summaryClass}>
            <ToggleCaret />
            On this page
          </summary>
          <ul className="m-0 list-none p-0 pb-1">
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  style={{ paddingLeft: `${1.875 + (h.level - top) * 0.75}rem` }}
                  className={cn(linkClass, notion.label)}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {showSiblings ? (
        <details className={cn(toggleClass, "md:hidden")}>
          <summary className={summaryClass}>
            <ToggleCaret />
            <span className="min-w-0 truncate">More in {collection?.name ?? "this help center"}</span>
          </summary>
          <ul className="m-0 list-none p-0 pb-1">
            {siblings.map((a) => {
              const active = a.id === activeArticleId;
              return (
                <li key={a.id}>
                  <Link
                    href={helpArticleHref(a.slug)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      linkClass,
                      "pl-[1.875rem]",
                      active ? cn("bg-[#37352F]/[0.06] font-medium dark:bg-white/[0.07]", notion.text) : notion.label,
                    )}
                  >
                    {a.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
