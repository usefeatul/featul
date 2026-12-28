"use client"

import React from "react"
import Link from "next/link"
import { StarIcon } from "@featul/ui/icons/star"
import { cn } from "@featul/ui/lib/utils"
import { FolderSection } from "@/components/landing/folder-section"
import { FolderTab, type TAB_COLORS } from "@/components/landing/folder-tab"
import { PageHero } from "@/components/landing/page-hero"
import { Sand } from "@/components/landing/sand"
import { columnClass, displayClass, focusRingClass } from "@/components/landing/shared"
import { HeadingHighlight } from "@/components/shared/heading-highlight"
import { faqItems } from "@/data/faqs"
import { homeFaq, pricingCopy } from "@/data/home"
import {
  type BillingCycle,
  type PricingPlanKey,
  PRICING_PLAN_ORDER,
  getPricingPlan,
} from "../../types/plan"

/* The same folder colourways as the pricing cards on the landing page. */
const PLAN_THEMES: Record<
  PricingPlanKey,
  { tab: keyof typeof TAB_COLORS; tabWidth: number; card: string; muted: string; button: string }
> = {
  free: {
    tab: "sky",
    tabWidth: 200,
    card: "bg-[#BFDEFF] [box-shadow:#FFFFFFB3_0_1.5px_0_inset,#7FB0E8_0_0_0_1.5px,#030A1C73_0_24px_60px]",
    muted: "text-[#27406E]",
    button: "bg-white text-[#0B1E40] [box-shadow:#7FB0E8_0_0_0_1.5px]",
  },
  starter: {
    tab: "yellow",
    tabWidth: 200,
    card: "bg-[#FFD86B] [box-shadow:#FFFFFFB3_0_1.5px_0_inset,#D4A526_0_0_0_1.5px,#030A1C73_0_24px_60px]",
    muted: "text-[#4A3A06]",
    button: "bg-[#0B1E40] text-white",
  },
  professional: {
    tab: "lilac",
    tabWidth: 200,
    card: "bg-[#CDC0FA] [box-shadow:#FFFFFFB3_0_1.5px_0_inset,#9A87DF_0_0_0_1.5px,#030A1C73_0_24px_60px]",
    muted: "text-[#332771]",
    button: "bg-[#0B1E40] text-white",
  },
}

export function PricingPlans() {
  const [billingCycle, setBillingCycle] = React.useState<BillingCycle>("monthly")
  // The suffix only animates once the visitor switches cycles, never on first paint.
  const [cycleChanged, setCycleChanged] = React.useState(false)

  return (
    <div className="flex flex-col items-center">
      <BillingCycleTabs
        billingCycle={billingCycle}
        onChange={(value) => {
          setCycleChanged(true)
          setBillingCycle(value)
        }}
      />

      <div className="mt-28 grid w-full max-w-[420px] gap-x-7.5 gap-y-24 lg:max-w-none lg:grid-cols-3">
        {PRICING_PLAN_ORDER.map((planKey) => (
          <PricingPlanCard
            key={planKey}
            planKey={planKey}
            billingCycle={billingCycle}
            cycleChanged={cycleChanged}
          />
        ))}
      </div>
    </div>
  )
}

export default function Pricing() {
  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="Pricing">
      <PageHero
        title={
          <>
            <span className="inline-block">{pricingCopy.title}</span>{" "}
            <HeadingHighlight>{pricingCopy.highlight}</HeadingHighlight>
          </>
        }
        description={<p>{pricingCopy.description}</p>}
        className="pb-8 sm:pb-10"
      />

      <section className="relative overflow-clip bg-[#0B1E40] pb-32 pt-2 lg:pb-40" aria-label="Plans">
        <Sand grain="dark" dunes="pricing" tone="#17335F" size="max(100%, 1440px) 1100px" position="50% 0%" />
        <div className={columnClass}>
          <PricingPlans />
        </div>
      </section>

      <PricingFaq />
    </main>
  )
}

function PricingPlanCard({
  planKey,
  billingCycle,
  cycleChanged,
}: {
  planKey: PricingPlanKey
  billingCycle: BillingCycle
  cycleChanged: boolean
}) {
  const plan = getPricingPlan(planKey)
  const theme = PLAN_THEMES[planKey]
  const yearly = billingCycle === "yearly"
  const chargedLabel =
    planKey === "free"
      ? "Free"
      : yearly
        ? `£${plan.yearlyPrice} / yr`
        : `£${plan.monthlyPrice} / mo`

  return (
    <section className={cn("relative flex min-w-0 flex-col rounded-3xl p-7 xl:p-9", theme.card)}>
      <Sand grain="light" />
      <h3 className="absolute left-7 top-[-63.5px] text-[#0B1E40]">
        <FolderTab color={theme.tab} width={theme.tabWidth} className="relative">
          <span className="relative text-[17px] font-semibold">{plan.name}</span>
        </FolderTab>
      </h3>

      {planKey === "professional" ? (
        <p className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-[#0B1E40] px-3 py-1.5 text-xs font-semibold text-white">
          <StarIcon width={10} height={10} className="fill-current" aria-hidden />
          Most popular
        </p>
      ) : null}

      <p className="relative flex items-baseline gap-1.5">
        <span className={cn(displayClass, "text-[80px] leading-21 tabular-nums text-[#0B1E40]")}>
          <AnimatedPrice value={yearly ? plan.yearlyPrice : plan.monthlyPrice} />
        </span>
        <span
          key={billingCycle}
          className={cn(
            "text-[17px]",
            theme.muted,
            cycleChanged &&
              "animate-in fade-in slide-in-from-bottom-1 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          )}
        >
          /{yearly ? "year" : "mo"}
        </span>
      </p>
      <p className={cn("relative pb-6 text-base", theme.muted)}>{plan.note}</p>

      <Link
        href={plan.href}
        className={cn(
          "relative flex h-14 items-center justify-center rounded-[14px] px-4 text-base font-semibold transition-transform hover:-translate-y-px motion-reduce:transform-none",
          theme.button,
          focusRingClass,
        )}
      >
        {getPlanCtaLabel(planKey)}
      </Link>

      <dl className="relative mt-7 space-y-2.5 rounded-2xl bg-white/55 px-5 py-4 text-[15px] leading-5 text-[#0B1E40]">
        {plan.highlights.map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-3">
            <dt>{item.label}</dt>
            <dd className="shrink-0 font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t border-[#0B1E4024] pt-2.5">
          <dt>Charged</dt>
          <dd className="shrink-0 font-semibold tabular-nums">{chargedLabel}</dd>
        </div>
      </dl>

      <ul className="relative flex flex-col pt-3 text-[#0B1E40]">
        {plan.features.map((feature) => (
          <li
            key={feature.title}
            className="flex items-start gap-2.5 border-b border-[#0B1E4024] py-3 text-[15px] leading-5 last:border-b-0"
          >
            <span className="select-none font-semibold opacity-55" aria-hidden>
              +
            </span>
            <span>{feature.title}</span>
          </li>
        ))}
      </ul>

      <div className={cn("relative mt-auto pt-6 text-center text-[13px] leading-5", theme.muted)}>
        <p>{planKey !== "free" && yearly ? pricingCopy.yearlyNote : plan.finePrint}</p>
        {plan.trialDays ? <p>{pricingCopy.trialNote}</p> : null}
      </div>
    </section>
  )
}

function AnimatedPrice({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = React.useState(value)
  const previousValue = React.useRef(value)

  React.useEffect(() => {
    const from = previousValue.current
    previousValue.current = value

    if (from === value) {
      setDisplayValue(value)
      return
    }

    // A plain rAF tween keeps framer-motion out of the pricing bundle.
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 550)
      const eased = 1 - (1 - t) ** 4
      setDisplayValue(Math.round(from + (value - from) * eased))
      if (t < 1) frame = requestAnimationFrame(step)
    })

    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span>£{displayValue}</span>
}

function BillingCycleTabs({
  billingCycle,
  onChange,
}: {
  billingCycle: BillingCycle
  onChange: (value: BillingCycle) => void
}) {
  const options: { value: BillingCycle; label: React.ReactNode }[] = [
    { value: "monthly", label: "Monthly" },
    {
      value: "yearly",
      label: (
        <>
          Yearly
          <span className="ml-1.5 rounded-full bg-[#ABE8CB] px-2 py-0.5 text-[11px] font-semibold text-[#06301F]">
            2 months free
          </span>
        </>
      ),
    },
  ]

  return (
    <div role="group" aria-label="Billing cycle" className="relative flex gap-1 rounded-full bg-white/10 p-1.25">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={billingCycle === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex cursor-pointer items-center rounded-full px-5 py-2.5 text-[15px] leading-4.5 transition-colors",
            billingCycle === option.value
              ? "bg-white font-semibold text-[#0B1E40]"
              : "font-medium text-[#D6E4FA] hover:text-white",
            focusRingClass,
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** Underlined questions on cream, like the landing page. Native `details`, so answers are in the HTML. */
function PricingFaq() {
  return (
    <FolderSection
      label="Questions"
      className="mt-0"
      contentClassName="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between"
      data-component="FAQ"
    >
      <div className="shrink-0 lg:w-100">
        <h2 className={cn(displayClass, "text-balance text-5xl leading-none tracking-[-0.022em] text-[#0B1E40] sm:text-6xl")}>
          {homeFaq.title}
        </h2>
        <p className="mt-5 max-w-sm text-base leading-7 text-[#4A5670]">{homeFaq.description}</p>
      </div>

      <div className="w-full lg:max-w-175">
        {faqItems.map((item) => (
          <details key={item.id} name="pricing-faq" className="group border-b border-[#0B1E4026]">
            <summary
              className={cn(
                "flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[#0B1E40] group-first:pt-0 [&::-webkit-details-marker]:hidden",
                focusRingClass,
              )}
            >
              <span className="font-[family-name:var(--font-bricolage)] text-xl font-semibold leading-7 [font-variation-settings:'wdth'_85,'opsz'_48] sm:text-2xl sm:leading-8">
                {item.question}
              </span>
              <span aria-hidden className="text-[32px] font-light leading-8">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="max-w-160 pb-7 text-base leading-7 text-[#4A5670]">{item.answer}</p>
          </details>
        ))}
      </div>
    </FolderSection>
  )
}

function getPlanCtaLabel(planKey: PricingPlanKey): string {
  const plan = getPricingPlan(planKey)
  if (plan.trialDays) return `Start ${plan.trialDays}-day free trial`
  if (planKey === "free") return "Get Free"
  if (planKey === "starter") return "Get Starter"
  return "Get Professional"
}
