import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { DEFAULT_DESCRIPTION } from "@/config/seo";
import { landingFaqs } from "@/data/landing";
import { summarizePricingPlans } from "@/types/plan";
import { buildFaqPageSchema } from "@/lib/schema";
import { serializeJsonLd } from "@/lib/security";
import { LandingBand } from "@/components/landing/bands";
import { LandingClosing } from "@/components/landing/closing";
import { LandingFaq } from "@/components/landing/faq";
import { LandingHero } from "@/components/landing/hero";
import { LandingPricing } from "@/components/landing/pricing";
import { Sand } from "@/components/landing/sand";
import { LandingWorks } from "@/components/landing/works";
import { HomeScrollMemory } from "@/components/home/scroll-restoration";

export const metadata: Metadata = createPageMetadata({
  title: "Customer Feedback, Roadmaps & Changelogs | Featul",
  description: DEFAULT_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
  aiSummary: `Featul's homepage: an open source, EU-hosted tool for customer feedback boards with voting, public or private roadmaps, and changelogs. Priced per workspace: ${summarizePricingPlans()}.`,
});

export default function Home() {
  const faqSchema = buildFaqPageSchema(
    landingFaqs.map((item) => ({ question: item.question, answer: item.answer })),
  );

  return (
    <main id="home-content" data-page="home" className="overflow-x-clip">
      <HomeScrollMemory />
      <script
        id="home-faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      {/* One dune field behind both, so they read as a single surface */}
      <div className="relative bg-[#0B1E40]">
        <Sand grain="dark" dunes="top" tone="#1A386A" size="max(100%, 1440px) 100%" />
        <LandingHero />
        <LandingWorks />
      </div>
      <LandingBand name="feedback" />
      <LandingBand name="roadmap" />
      <LandingBand name="changelog" />
      <LandingBand name="help" />
      <LandingPricing />
      <LandingFaq />
      <LandingClosing />
    </main>
  );
}
