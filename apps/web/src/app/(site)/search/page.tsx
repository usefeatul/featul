import { CardGrid, cellClass, cellLinkClass } from "@/components/landing/card-grid";
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@featul/ui/lib/utils"
import { DEFINITIONS } from "@/content/definitions"
import { TOOL_CATEGORIES } from "@/types/tools"
import { FolderSection } from "@/components/landing/folder-section"
import { PageHero } from "@/components/landing/page-hero"
import {
  displayClass,
  focusRingClass,
  yellowButtonClass,
} from "@/components/landing/shared"
import { createPageMetadata } from "@/lib/seo"

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Search Featul",
    description:
      "Search Featul definitions, calculators, and resources for SaaS metrics, product feedback, and growth.",
    path: "/search",
  }),
  robots: { index: false, follow: true },
}

type Props = {
  searchParams: Promise<{ q?: string }>
}

function normalizeQuery(input?: string) {
  return input?.trim().toLowerCase() ?? ""
}

function ResultCard({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <Link
      href={href}
      className={cn(cellLinkClass, "flex w-full items-start justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6")}
    >
      <span>
        <span className="block text-base font-semibold leading-snug text-foreground group-hover:text-primary">
          {title}
        </span>
        <span className="mt-1.5 block text-sm leading-6 text-muted-foreground">{description}</span>
      </span>
      <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams
  const query = normalizeQuery(q)

  const definitionResults = query
    ? DEFINITIONS.filter(
        (def) =>
          def.slug.includes(query) ||
          def.name.toLowerCase().includes(query) ||
          def.short.toLowerCase().includes(query) ||
          (def.synonyms ?? []).some((synonym) => synonym.toLowerCase().includes(query)),
      ).slice(0, 12)
    : []

  const toolResults = query
    ? TOOL_CATEGORIES.flatMap((category) =>
        category.tools
          .filter(
            (tool) =>
              tool.slug.includes(query) ||
              tool.name.toLowerCase().includes(query) ||
              tool.description.toLowerCase().includes(query),
          )
          .map((tool) => ({
            categorySlug: category.slug,
            tool,
          })),
      ).slice(0, 12)
    : []

  const hasQuery = query.length > 0
  const hasResults = definitionResults.length > 0 || toolResults.length > 0

  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="Search">
      <PageHero
        title="Search"
        description={<p>Find definitions, calculators, and resources across Featul.</p>}
        className="pb-24 sm:pb-28"
      >
        <form action="/search" method="get" className="mt-3 w-full max-w-xl">
          <label htmlFor="site-search" className="sr-only">
            Search
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id="site-search"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Search definitions and tools…"
              className="h-13 w-full min-w-0 rounded-[10px] border-[1.5px] border-[#1F5699] bg-white px-4 text-base text-[#0B1E40] placeholder:text-[#4A5670] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-1"
            />
            <button
              type="submit"
              className={cn(yellowButtonClass, "h-13 shrink-0 cursor-pointer rounded-[10px] px-7 text-base", focusRingClass)}
            >
              Search
            </button>
          </div>
        </form>
      </PageHero>

      {!hasQuery || !hasResults ? (
        <FolderSection label="Results" className="mt-0 flex-1">
          <p className="text-base text-muted-foreground">
            {hasQuery
              ? `No results for “${q}”. Try a metric name like MRR or churn.`
              : "Enter a term to search definitions and calculators."}
          </p>
        </FolderSection>
      ) : null}

      {definitionResults.length > 0 ? (
        <FolderSection label="Glossary" className="mt-0">
          <h2 className={cn(displayClass, "mb-6 text-3xl leading-tight tracking-[-0.02em] text-[#0B1E40] sm:text-4xl")}>Definitions</h2>
          <CardGrid>
            {definitionResults.map((def) => (
              <li key={def.slug} className={cellClass}>
                <ResultCard href={`/definitions/${def.slug}`} title={def.name} description={def.short} />
              </li>
            ))}
          </CardGrid>
        </FolderSection>
      ) : null}

      {toolResults.length > 0 ? (
        <FolderSection label="Free tools" surface="mint" className={definitionResults.length > 0 ? undefined : "mt-0"}>
          <h2 className={cn(displayClass, "mb-6 text-3xl leading-tight tracking-[-0.02em] text-[#0B1E40] sm:text-4xl")}>Tools &amp; Calculators</h2>
          <CardGrid>
            {toolResults.map(({ categorySlug, tool }) => (
              <li key={`${categorySlug}-${tool.slug}`} className={cellClass}>
                <ResultCard
                  href={`/tools/categories/${categorySlug}/${tool.slug}`}
                  title={tool.name}
                  description={tool.description}
                />
              </li>
            ))}
          </CardGrid>
        </FolderSection>
      ) : null}
    </main>
  )
}
