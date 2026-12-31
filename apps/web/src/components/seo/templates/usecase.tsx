/**
 * UseCaseTemplate - Smart template for Use Case pages
 *
 * Folder hero on top, then folder sections that line up with it.
 */

import Link from "next/link";
import { FolderSection } from "@/components/landing/folder-section";
import { cardClass, columnClass, focusRingClass } from "@/components/landing/shared";
import { RelatedLinks } from "@/components/seo/links";
import { SeoFaq } from "@/components/seo/faq";
import { SectionHeading, } from "@/components/seo/section";
import { UseCaseHero } from "@/components/use-cases/hero";
import { Promotion } from "@/components/shared/promotion";
import { cn } from "@featul/ui/lib/utils";
import type { UseCasePageData } from "@/lib/data/programmatic/generators";
import type { RelatedLink } from "@/lib/seo/interlink";
import { SITE_URL } from "@/config/seo";
import { serializeJsonLd } from "@/lib/security";
import {
  buildFaqPageSchema,
  buildUseCasesBreadcrumbSchema,
} from "@/lib/schema";

interface Props {
  data: UseCasePageData;
  relatedLinks: RelatedLink[];
}

const printGridClass = "mt-10 grid gap-4 sm:grid-cols-2 lg:gap-5";
const printTitleClass = "text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]";
const printTextClass = "text-pretty text-base leading-6.25 text-[#5B6477]";

/** Underlined link with an arrow, like the "learn more" links on the home page. */
function IndexLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-sm text-[17px] font-semibold text-[#0B1E40] underline decoration-[1.5px] underline-offset-[5px]",
        focusRingClass,
      )}
    >
      {children}
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none">
        <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

export function UseCaseTemplate({ data, relatedLinks }: Props) {
  const { meta, useCase, sections, faqs } = data;

  const faqSchema = buildFaqPageSchema(faqs);
  const breadcrumbSchema = buildUseCasesBreadcrumbSchema({
    siteUrl: SITE_URL,
    slug: useCase.slug,
    name: useCase.title,
  });
  const badge = useCase.industry ?? useCase.persona ?? "Use case";

  return (
    <main className="min-h-screen overflow-x-clip">
      <script
        id="usecase-faq-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      <script
        id="usecase-breadcrumb-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />

      <UseCaseHero title={meta.h1} description={sections.intro} badge={badge} />

      <FolderSection label="Pain points" data-component="UseCaseChallenge">
        <SectionHeading
          title="The challenge"
          description="Common friction points this use case is built to solve."
        />
        <ul className={cn(printGridClass, sections.painPoints.length % 3 === 0 && "lg:grid-cols-3")}>
          {sections.painPoints.map((item, i) => (
            <li key={i} className={cn(cardClass, "flex min-w-0 flex-col gap-2 p-6")}>
              <h3 className={printTitleClass}>{item.problem}</h3>
              <p className={printTextClass}>{item.impact}</p>
            </li>
          ))}
        </ul>
      </FolderSection>

      <FolderSection
        label="Workflow"
        surface="yellow"
        data-component="UseCaseSolution"
      >
        <SectionHeading
          title="How Featul helps"
          description="A clearer workflow from feedback intake to shipped updates."
        />
        <ul className={cn(printGridClass, sections.solutions.length % 3 === 0 && "lg:grid-cols-3")}>
          {sections.solutions.map((item, i) => (
            <li key={i} className={cn(cardClass, "flex min-w-0 flex-col gap-2 p-6")}>
              <h3 className={printTitleClass}>{item.solution}</h3>
              <p className={printTextClass}>{item.benefit}</p>
            </li>
          ))}
        </ul>
      </FolderSection>

      <div
        data-component="UseCaseVerdict"
        className={cn(columnClass, "pb-24 pt-16 sm:pb-28 sm:pt-20")}
      >
        <Promotion
          action={badge}
          title="Put this use case into practice with Featul."
          description="Start free, invite your team, and ship a clearer feedback workflow in minutes."
          label="Try Featul free"
        />
      </div>

      <FolderSection label="FAQ" surface="yellow" data-component="UseCaseFaqs">
        <SeoFaq
          idPrefix={`faq-${useCase.slug}`}
          title="Frequently asked questions"
          items={faqs}
        />
      </FolderSection>

      <FolderSection label="Read next">
        <RelatedLinks
          links={relatedLinks}
          title="Related resources"
          className="mb-8 border-t-0 !py-0"
        />
        <IndexLink href="/use-cases">View all use cases</IndexLink>
      </FolderSection>
    </main>
  );
}

export default UseCaseTemplate;
