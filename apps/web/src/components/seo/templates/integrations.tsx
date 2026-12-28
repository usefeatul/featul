/**
 * IntegrationsTemplate - Smart template for Integration pages
 *
 * Folder hero on top, then folder sections that line up with it.
 */

import { CardGrid, cellBodyClass, cellClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import { FolderSection } from "@/components/landing/folder-section";
import { columnClass } from "@/components/landing/shared";
import { serializeJsonLd } from "@/lib/security";
import {
  buildFaqPageSchema,
  buildIntegrationsBreadcrumbSchema,
} from "@/lib/schema";
import type { IntegrationPageData } from "@/lib/data/programmatic/generators";
import type { RelatedLink } from "@/lib/seo/interlink";
import { SITE_URL } from "@/config/seo";
import { IntegrationHero } from "@/components/integrations/hero";
import { Promotion } from "@/components/shared/promotion";
import { RelatedLinks } from "@/components/seo/links";
import { BackToIndexLink } from "@/components/seo/back";
import { SeoFaq } from "@/components/seo/faq";
import { SectionHeading, } from "@/components/seo/section";
import { cn } from "@featul/ui/lib/utils";

interface Props {
  data: IntegrationPageData;
  relatedLinks: RelatedLink[];
}

export function IntegrationsTemplate({ data, relatedLinks }: Props) {
  const { meta, integration, sections, faqs } = data;

  const faqSchema = buildFaqPageSchema(faqs);
  const breadcrumbSchema = buildIntegrationsBreadcrumbSchema({
    siteUrl: SITE_URL,
    slug: integration.slug,
    name: integration.name,
  });

  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `Featul + ${integration.name} Integration`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web application",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "GBP",
    },
  };

  return (
    <main className="min-h-screen overflow-x-clip">
      <script
        id="integration-faq-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      <script
        id="integration-breadcrumb-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <script
        id="integration-software-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareSchema) }}
      />

      <IntegrationHero
        name={integration.name}
        description={sections.intro}
        slug={integration.slug}
        website={integration.website}
      />

      <FolderSection label="Benefits" data-component="IntegrationBenefits">
        <SectionHeading
          title={`Why connect ${integration.name}`}
          description={`What your team gets when Featul and ${integration.name} work together.`}
        />
        <CardGrid cols={sections.benefits.length % 3 === 0 ? 3 : 2} className="mt-10">
          {sections.benefits.map((benefit, i) => {
            const showTitle = benefit.title !== `Benefit ${i + 1}`;

            return (
              <li key={i} className={cellClass}>
                <div className={cellBodyClass}>
                  {showTitle ? <h3 className={cellTitleClass}>{benefit.title}</h3> : null}
                  <p className={showTitle ? cellTextClass : cellTitleClass}>{benefit.description}</p>
                </div>
              </li>
            );
          })}
        </CardGrid>
      </FolderSection>

      <FolderSection
        label="Setup"
        surface="sky"
        data-component="IntegrationHowTo"
        contentClassName="grid gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12"
      >
        <SectionHeading
          title="How to connect"
          description={`A short setup path from Featul into ${integration.name}.`}
        />
        <CardGrid as="ol" cols={1}>
          {sections.howItWorks.map((step, i) => (
            <li key={i} className={cellClass}>
              <div className={cn(cellBodyClass, "flex-row items-center gap-4")}>
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background"
                >
                  {i + 1}
                </span>
                <span className="text-pretty text-sm leading-6 text-accent">{step}</span>
              </div>
            </li>
          ))}
        </CardGrid>
      </FolderSection>

      {sections.extra?.length ? (
        <FolderSection label="In detail" data-component="IntegrationGuide">
          <SectionHeading
            title={`${integration.name} integrations in more detail`}
          />
          <div className="mt-8 divide-y-[1.5px] divide-border">
            {sections.extra.map((section) => (
              <article
                key={section.title}
                className="grid gap-3 py-8 last:pb-0 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12"
              >
                <h3 className="text-balance text-lg font-semibold leading-snug text-foreground sm:text-xl">
                  {section.title}
                </h3>
                <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                  {section.body}
                </p>
              </article>
            ))}
          </div>
        </FolderSection>
      ) : null}

      <div
        data-component="IntegrationVerdict"
        className={cn(columnClass, "pb-24 pt-16 sm:pb-28 sm:pt-20")}
      >
        <Promotion
          action={meta.h1}
          title={`Connect ${integration.name} and keep feedback moving.`}
          description="Set up in minutes. Triage where your team already works."
          label={`Connect ${integration.name}`}
        />
      </div>

      <FolderSection label="FAQ" surface="sky" data-component="IntegrationFaqs">
        <SeoFaq
          idPrefix={`faq-${integration.slug}`}
          title={`FAQs about ${integration.name}`}
          description="Common setup and usage questions."
          items={faqs}
        />
      </FolderSection>

      <FolderSection label="Read next">
        <RelatedLinks
          links={relatedLinks}
          title="Related resources"
          className="mb-8 border-t-0 !py-0"
        />
        <BackToIndexLink href="/integrations">
          View all integrations
        </BackToIndexLink>
      </FolderSection>
    </main>
  );
}

export default IntegrationsTemplate;
