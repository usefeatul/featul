import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/config/seo"
import { faqItems } from "@/data/faqs"
import { homeFaq, pricingCopy } from "@/data/home"
import { landingBands, landingFaqs, landingFaqTitle, landingHero, landingWorks } from "@/data/landing"
import { PRICING_PLAN_ORDER, PRICING_PLANS, formatPricingPrice, summarizePricingPlans } from "@/types/plan"
import { blocks, faq, heading, link, list, table } from "../format"
import type { MarkdownRegistry } from "../types"

// Keep in sync with the `metadata` export of src/app/(site)/pricing/page.tsx.
export const PRICING_SUMMARY = "Simple, honest pricing with a free tier and startup‑friendly plans."

function renderPlans() {
  const rows = PRICING_PLAN_ORDER.map((key) => {
    const plan = PRICING_PLANS[key]
    return [plan.name, formatPricingPrice(plan, "monthly"), formatPricingPrice(plan, "yearly"), plan.note]
  })
  const limits = PRICING_PLANS.free.highlights.map((highlight) => [
    highlight.label,
    ...PRICING_PLAN_ORDER.map(
      (key) => PRICING_PLANS[key].highlights.find((item) => item.label === highlight.label)?.value ?? "",
    ),
  ])

  const plans = PRICING_PLAN_ORDER.map((key) => {
    const plan = PRICING_PLANS[key]
    return blocks(
      heading(3, plan.name),
      `${plan.note}. ${formatPricingPrice(plan, "monthly")}, or ${formatPricingPrice(plan, "yearly")}.`,
      list(plan.features.map((feature) => feature.title)),
      [plan.finePrint, key !== "free" ? `Yearly billing: ${pricingCopy.yearlyNote}` : "", plan.trialDays ? `${plan.trialDays}-day free trial. ${pricingCopy.trialNote}` : ""]
        .filter(Boolean)
        .join(" "),
    )
  })

  return blocks(
    table(["Plan", "Monthly", "Yearly", "For"], rows),
    heading(2, "Limits"),
    table(["", ...PRICING_PLAN_ORDER.map((key) => PRICING_PLANS[key].name)], limits),
    heading(2, "Plans"),
    plans.join("\n\n"),
  )
}

export const coreRoutes = {
  "/": {
    section: "core",
    static: true,
    entries: () => [
      {
        path: "/",
        title: "Home",
        description: "What Featul is: feedback boards, voting, roadmaps, changelogs, widget, and custom domains.",
      },
    ],
    render: () => ({
      title: `${SITE_NAME}: ${landingHero.title}`,
      summary: DEFAULT_DESCRIPTION,
      path: "/",
      body: blocks(
        landingHero.description,
        ...Object.values(landingBands).flatMap((band) => [
          heading(2, band.title.join(" ")),
          band.description,
          list(band.cards.map((card) => `**${card.title}.** ${card.body}`)),
          link(band.cta, band.href),
        ]),
        heading(2, landingWorks.title),
        list(
          landingWorks.items.map(
            (item) => `${link(item.name, item.href)}: ${item.description}`,
          ),
        ),
        `${landingWorks.mcp.title}: ${link("MCP server", landingWorks.mcp.href)} at ${landingWorks.mcp.url}`,
        heading(2, "Pricing"),
        renderPlans().split("\n## Limits")[0]!,
        heading(2, landingFaqTitle.join(" ")),
        faq(landingFaqs),
      ),
      related: [
        { label: "Pricing", href: "/pricing" },
        { label: "Documentation", href: "/docs/getting-started/overview" },
        { label: "Featurebase and Canny alternatives", href: "/alternatives" },
        { label: "Integrations", href: "/integrations" },
        { label: "Use cases", href: "/use-cases" },
      ],
    }),
  },
  "/pricing": {
    section: "core",
    static: true,
    entries: () => [
      {
        path: "/pricing",
        title: "Pricing",
        description: `${summarizePricingPlans()}; flat per-workspace plans in GBP, not per seat.`,
      },
    ],
    render: () => ({
      title: `Pricing: ${pricingCopy.title} ${pricingCopy.highlight}`,
      summary: PRICING_SUMMARY,
      path: "/pricing",
      body: blocks(
        `${pricingCopy.description} Prices are in GBP. Plans are billed per workspace, not per seat.`,
        renderPlans(),
        heading(2, homeFaq.title),
        faq(faqItems),
      ),
      related: [
        { label: "Featul home", href: "/" },
        { label: "Getting started", href: "/docs/getting-started" },
        { label: "Featurebase and Canny alternatives", href: "/alternatives" },
      ],
    }),
  },
} satisfies Pick<MarkdownRegistry, "/" | "/pricing">
