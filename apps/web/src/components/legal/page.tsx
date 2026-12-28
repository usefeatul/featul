import { FolderSection } from "@/components/landing/folder-section"
import { PageHero } from "@/components/landing/page-hero"
import { DocsToc } from "@/components/docs/toc"
import LegalMarkdown, { extractLegalToc } from "@/components/legal/markdown"
import { readLegalMarkdown } from "@/lib/markdown"
import type { LegalSlug } from "@/types/legal"

const SECTION_LABELS: Record<LegalSlug, string> = {
  privacy: "The policy",
  terms: "The terms",
  gdpr: "Compliance",
}

type LegalPageProps = {
  slug: LegalSlug
}

function stripLegalHeader(markdown: string) {
  // Title + last-updated live in the page header — remove the duplicated markdown intro.
  return markdown
    .replace(/^\s*#\s+.+\r?\n+/, "")
    .replace(/^\s*\*\*Last updated:\*\*[^\n]*\r?\n+/i, "")
    .replace(/^\s*Last updated:\s*[^\n]*\r?\n+/i, "")
    .trimStart()
}

export default async function LegalPage({ slug }: LegalPageProps) {
  const { content, frontmatter } = await readLegalMarkdown(slug)
  const body = stripLegalHeader(content)
  const toc = extractLegalToc(body)

  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="LegalPage">
      <PageHero
        title={frontmatter.title}
        description={
          <>
            {frontmatter.description ? <p>{frontmatter.description}</p> : null}
            {frontmatter.lastUpdated ? (
              <p className={frontmatter.description ? "mt-3 text-sm" : "text-sm"}>
                Last updated: {frontmatter.lastUpdated}
              </p>
            ) : null}
          </>
        }
        className="pb-24 sm:pb-28"
      />

      <FolderSection label={SECTION_LABELS[slug]} className="mt-0 flex-1">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_240px]">
          <article className="prose min-w-0 max-w-[46rem] text-left [--tw-prose-body:var(--muted-foreground)] [--tw-prose-bold:var(--foreground)] [--tw-prose-bullets:var(--primary)] [--tw-prose-counters:var(--muted-foreground)] [--tw-prose-headings:var(--foreground)] [--tw-prose-hr:var(--border)] [--tw-prose-links:var(--primary)] prose-headings:text-left prose-h2:mt-12 prose-h2:text-3xl prose-h2:font-bold prose-h3:text-lg prose-h3:font-semibold [&>:first-child]:mt-0">
            <LegalMarkdown markdown={body} />
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-25 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6">
              <DocsToc items={toc} />
            </div>
          </aside>
        </div>
      </FolderSection>
    </main>
  )
}
