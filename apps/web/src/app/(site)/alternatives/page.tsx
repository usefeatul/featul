import { FolderSection } from "@/components/landing/folder-section";
import { getAllAlternatives } from "@/config/alternatives";
import { ROUNDUP_FAQS } from "@/config/alternatives-roundup";
import AlternativesList from "@/components/alternatives/list";
import { AlternativesIndexHero } from "@/components/alternatives/index";
import { AlternativesRoundup } from "@/components/alternatives/roundup";
import { FaqAccordion } from "@/components/shared/accordion";
import { FaqColumns } from "@/components/alternatives/faq-columns";
import { SectionHeading } from "@/components/alternatives/section";
import { createPageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/config/seo";
import { serializeJsonLd } from "@/lib/security";
import {
  buildAlternativesItemListSchema,
  buildFaqPageSchema,
} from "@/lib/schema";

export const metadata = createPageMetadata({
  aiSummary:
    "A 2026 roundup comparing Featul with Featurebase, Canny, Frill, UserJot, Productboard, and other feedback tools on pricing model, open source, self-hosting, EU hosting, and changelogs, with links to each one-to-one comparison.",
  title: "Best Featurebase alternatives 2026 | Featul vs Canny",
  description:
    "Compare the best Featurebase and Canny alternatives in 2026. Featul, Frill, UserJot, and Productboard side by side on pricing, open source, EU hosting, and changelogs.",
  path: "/alternatives",
  absoluteTitle: true,
});

export default function AlternativesIndexPage() {
  const allAlternatives = getAllAlternatives().sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const faqSchema = buildFaqPageSchema(
    ROUNDUP_FAQS.items.map((item) => ({
      question: item.question,
      answer: item.answer,
    })),
  );

  return (
    <main className="overflow-x-clip">
      <script
        id="alternatives-itemlist-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildAlternativesItemListSchema({
              siteUrl: SITE_URL,
              items: allAlternatives.map((item) => ({
                name: item.name,
                slug: item.slug,
              })),
            }),
          ),
        }}
      />
      <script
        id="alternatives-faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      <AlternativesIndexHero />
      <AlternativesRoundup />
      <FolderSection label="All comparisons">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading title="Every Featul vs page" />
          <span className="rounded-full border border-[#DDD3BC] bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {allAlternatives.length} comparisons
          </span>
        </div>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
          Detailed Featurebase, Canny, Productboard, and other alternative
          pages with feature tables, migration notes, and honest tradeoffs.
        </p>

        <div className="mt-10">
          <AlternativesList items={allAlternatives} />
        </div>
      </FolderSection>
      <FolderSection label="Questions" surface="lilac">
        <FaqColumns>
          <FaqAccordion
            title="FAQs about Featurebase and Canny alternatives"
            description={ROUNDUP_FAQS.description}
            items={ROUNDUP_FAQS.items}
          />
        </FaqColumns>
      </FolderSection>
    </main>
  );
}
