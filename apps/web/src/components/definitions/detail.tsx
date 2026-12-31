"use client";
import { CardGrid, cellClass, cellLinkClass } from "@/components/landing/card-grid";
import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ArrowUpRight } from "lucide-react";
import { cn } from "@featul/ui/lib/utils";
import { FaqAccordion } from "@/components/shared/accordion";
import { FolderSection } from "@/components/landing/folder-section";
import { PageHero } from "@/components/landing/page-hero";
import { Plate } from "@/components/landing/print";
import { cardClass } from "@/components/landing/shared";
import {
  getDefinitionBySlug,
  getDefinitionContent,
} from "@/content/definitions";
import type { Definition } from "@/types/definitions";
import { findToolForDefinition } from "@/types/tools";

/** Heading on the left, text on the right, like the landing page's questions. */
const splitClass = "grid grid-cols-1 gap-x-16 gap-y-4 lg:grid-cols-[400px_minmax(0,1fr)]";

const headingClass = "text-3xl font-bold leading-tight text-foreground sm:text-4xl";

const proseClass = "space-y-4 text-base leading-8 text-muted-foreground";

const listClass =
  "mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-muted-foreground marker:text-primary";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={cn(splitClass, "border-t border-border pt-10 first:border-t-0 first:pt-0")}>
      <h2 className={headingClass}>{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function DefinitionDetail({ def }: { def: Definition }) {
  const overview = def.overview ?? `${def.practical} ${def.expert}`;
  const full = getDefinitionContent(def);
  const formatPublishedLabel = (input?: string): string => {
    const base = input || "2025-11-13";
    const normalized = (() => {
      const v = base.replace(/\//g, "-");
      const m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (!m) return v;
      const y = m[1];
      const mm = m[2]!.padStart(2, "0");
      const dd = m[3]!.padStart(2, "0");
      return `${y}-${mm}-${dd}`;
    })();
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) {
      return new Date("2025-11-13").toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };
  const publishedLabel = formatPublishedLabel(def.publishedAt);
  const author = def.author ?? "Jean Daly";
  const relatedTool = findToolForDefinition(def.slug);
  const relatedToolHref = relatedTool
    ? `/tools/categories/${relatedTool.categorySlug}/${relatedTool.tool.slug}`
    : null;
  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="DefinitionDetail">
      <PageHero
        title={def.name}
        description={
          <div>
            <p>{def.short}</p>
            <dl className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
              <div className="flex items-baseline gap-1.5">
                <dt>By</dt>
                <dd className="font-semibold">{author}</dd>
              </div>
              <div className="flex flex-wrap items-baseline gap-1.5">
                <dt>Published</dt>
                <dd>{publishedLabel}</dd>
              </div>
            </dl>
          </div>
        }
        meta={
          <Link
            href="/definitions"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          >
            <ChevronLeft className="size-4" />
            All definitions
          </Link>
        }
        className="pb-24 sm:pb-28"
      />

      <FolderSection label="The guide" className="mt-0">
        <article aria-label={`${def.name} guide`} className="w-full min-w-0 space-y-10">
          <Section title="Overview">
            <div className={proseClass}>
              {def.essay?.intro ? <p>{def.essay.intro}</p> : null}
              <p>{overview}</p>
            </div>
          </Section>

          <Section title="Definition">
            <div className={proseClass}>
              {def.essay?.analysis ? <p>{def.essay.analysis}</p> : null}
              <p>{full}</p>
            </div>
          </Section>

          {def.formula ? (
            <Section title={def.formula.title}>
              <div className={proseClass}>
                <p>{def.formula.body}</p>
                {def.essay?.formulaContext ? (
                  <p>{def.essay.formulaContext}</p>
                ) : null}
              </div>
              {def.formula.code || relatedToolHref ? (
                // The formula on a sky print, with the calculator link on the mat under it.
                <div className={cn(cardClass, "mt-5 flex flex-col p-2")}>
                  {def.formula.code ? (
                    <Plate tone="sky">
                      <pre className="relative whitespace-pre-wrap break-words px-5 py-5 font-[family-name:var(--font-geist-mono)] text-sm leading-7 text-[#0B1E40] sm:px-6">
                        <code>{def.formula.code}</code>
                      </pre>
                    </Plate>
                  ) : null}
                  {relatedToolHref ? (
                    <p className="px-3 py-3.5 text-sm leading-6 text-[#5B6477] sm:px-4">
                      Use the{" "}
                      <Link
                        href={relatedToolHref}
                        className="font-semibold text-[#0B1E40] underline decoration-[1.5px] underline-offset-4 hover:text-primary"
                      >
                        {relatedTool?.tool.name}
                      </Link>{" "}
                      to run this formula with your own numbers.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </Section>
          ) : null}

          {def.example ? (
            <Section title={def.example.title}>
              <div className={proseClass}>
                <p>{def.example.body}</p>
                {def.essay?.exampleContext ? (
                  <p>{def.essay.exampleContext}</p>
                ) : null}
              </div>
            </Section>
          ) : null}

          {def.pitfalls && def.pitfalls.length ? (
            <Section title="Common pitfalls">
              {def.essay?.pitfallsContext ? (
                <div className={proseClass}>
                  <p>{def.essay.pitfallsContext}</p>
                </div>
              ) : null}
              <ul className={cn(listClass, !def.essay?.pitfallsContext && "mt-0")}>
                {def.pitfalls.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </Section>
          ) : null}

          {def.benchmarks ? (
            <Section title="Benchmarks">
              <div className={proseClass}>
                <p>{def.benchmarks}</p>
                {def.essay?.benchmarksContext ? (
                  <p>{def.essay.benchmarksContext}</p>
                ) : null}
              </div>
            </Section>
          ) : null}

          {def.notes && def.notes.length ? (
            <Section title="Notes">
              {def.essay?.notesContext ? (
                <div className={proseClass}>
                  <p>{def.essay.notesContext}</p>
                </div>
              ) : null}
              <ul className={cn(listClass, !def.essay?.notesContext && "mt-0")}>
                {def.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </Section>
          ) : null}

          {def.useCases && def.useCases.length ? (
            <Section title="Use cases">
              <div className="space-y-5">
                {def.useCases.map((item) => (
                  <div key={item.title} className="space-y-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-base leading-8 text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}

          {def.sections?.map((section) => (
            <Section key={section.title} title={section.title}>
              <p className={proseClass}>{section.body}</p>
            </Section>
          ))}
        </article>
      </FolderSection>

      {def.related && def.related.length ? (
        <FolderSection label="Keep reading" surface="sky">
          <div className={splitClass}>
            <div>
              <h2 className={headingClass}>Related terms</h2>
              {def.essay?.relatedContext ? (
                <p className="mt-3 text-base leading-7 text-muted-foreground">
                  {def.essay.relatedContext}
                </p>
              ) : null}
            </div>
            <CardGrid as="div" cols={2} className="min-w-0">
              {def.related.map((r) => {
                const related = getDefinitionBySlug(r);
                return (
                  <Link
                    key={r}
                    href={`/definitions/${r}`}
                    className={cn(cellClass, cellLinkClass, "items-start justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6")}
                  >
                    <div>
                      <span className="text-base font-semibold leading-snug text-foreground group-hover:text-primary">
                        {related?.name ?? r}
                      </span>
                      {related?.short ? (
                        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                          {related.short}
                        </p>
                      ) : null}
                    </div>
                    <ArrowUpRight
                      className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
                      aria-hidden
                    />
                  </Link>
                );
              })}
            </CardGrid>
          </div>
        </FolderSection>
      ) : null}

      {def.faqs && def.faqs.length ? (
        <FolderSection label="Questions" data-component="DefinitionFAQ">
          {/* The accordion renders its title and its list as siblings, so they sit in two columns. */}
          <section
            aria-label="Frequently asked questions"
            className={cn(splitClass, "lg:[&>div:last-child]:mt-0")}
          >
            <FaqAccordion
              title="Questions & Answers"
              description={def.essay?.faqsContext}
              items={def.faqs.map((faq, index) => ({
                id: `${def.slug}-faq-${index}`,
                question: faq.q,
                answer: faq.a,
              }))}
            />
          </section>
        </FolderSection>
      ) : null}
    </main>
  );
}
