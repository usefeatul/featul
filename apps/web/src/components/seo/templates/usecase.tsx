/**
 * UseCaseTemplate - Smart template for Use Case pages
 *
 * Folder hero on top, then folder sections that line up with it.
 */

import { CardGrid, cellBodyClass, cellClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import { FolderSection } from "@/components/landing/folder-section";
import { columnClass } from "@/components/landing/shared";
import { RelatedLinks } from "@/components/seo/links";
import { BackToIndexLink } from "@/components/seo/back";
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
        <CardGrid cols={sections.painPoints.length % 3 === 0 ? 3 : 2} className="mt-10">
          {sections.painPoints.map((item, i) => (
            <li key={i} className={cellClass}>
              <div className={cellBodyClass}>
                <h3 className={cellTitleClass}>{item.problem}</h3>
                <p className={cellTextClass}>{item.impact}</p>
              </div>
            </li>
          ))}
        </CardGrid>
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
        <CardGrid cols={sections.solutions.length % 3 === 0 ? 3 : 2} className="mt-10">
          {sections.solutions.map((item, i) => (
            <li key={i} className={cellClass}>
              <div className={cellBodyClass}>
                <h3 className={cellTitleClass}>{item.solution}</h3>
                <p className={cellTextClass}>{item.benefit}</p>
              </div>
            </li>
          ))}
        </CardGrid>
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
        <BackToIndexLink href="/use-cases">View all use cases</BackToIndexLink>
      </FolderSection>
    </main>
  );
}

export default UseCaseTemplate;
