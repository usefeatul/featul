/**
 * IntegrationsTemplate - Smart template for Integration pages
 *
 * Folder hero on top, then folder sections that line up with it.
 */

import Link from "next/link";
import { FolderSection } from "@/components/landing/folder-section";
import { Plate } from "@/components/landing/print";
import { cardClass, columnClass, focusRingClass } from "@/components/landing/shared";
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
import { SeoFaq } from "@/components/seo/faq";
import { SectionHeading, } from "@/components/seo/section";
import { cn } from "@featul/ui/lib/utils";

interface Props {
  data: IntegrationPageData;
  relatedLinks: RelatedLink[];
}

const printTitleClass = "text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]";
const printTextClass = "text-pretty text-base leading-6.25 text-[#5B6477]";
const stepTones = ["sky", "apricot", "mint", "lilac", "yellow"] as const;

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
        <ul
          className={cn(
            "mt-10 grid gap-4 sm:grid-cols-2 lg:gap-5",
            sections.benefits.length % 3 === 0 && "lg:grid-cols-3",
          )}
        >
          {sections.benefits.map((benefit, i) => {
            const showTitle = benefit.title !== `Benefit ${i + 1}`;

            return (
              <li key={i} className={cn(cardClass, "flex min-w-0 flex-col gap-2 p-6")}>
                {showTitle ? <h3 className={printTitleClass}>{benefit.title}</h3> : null}
                <p className={showTitle ? printTextClass : printTitleClass}>{benefit.description}</p>
              </li>
            );
          })}
        </ul>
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
        <ol className="flex flex-col gap-4">
          {sections.howItWorks.map((step, i) => (
            <li key={i} className={cn(cardClass, "flex min-w-0 items-center gap-4 p-3.5 pr-6")}>
              <Plate
                tone={stepTones[i % stepTones.length]!}
                className="flex size-12 shrink-0 items-center justify-center"
              >
                <span aria-hidden className="relative text-lg font-bold text-[#0B1E40]">
                  {i + 1}
                </span>
              </Plate>
              <span className="text-pretty text-base leading-6.25 text-[#0B1E40]">{step}</span>
            </li>
          ))}
        </ol>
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
        <IndexLink href="/integrations">View all integrations</IndexLink>
      </FolderSection>
    </main>
  );
}

export default IntegrationsTemplate;
