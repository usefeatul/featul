"use client"

import React from "react"
import Link from "next/link"
import { StarIcon } from "@featul/ui/icons/star"
import { cn } from "@featul/ui/lib/utils"
import { FolderSection } from "@/components/landing/folder-section"
import { PageHero } from "@/components/landing/page-hero"
import { Plate, printClass, printStyle } from "@/components/landing/print"
import { Sand } from "@/components/landing/sand"
import { columnClass, displayClass, focusRingClass, yellowButtonClass } from "@/components/landing/shared"
import { tones, type ToneName } from "@/components/landing/tones"
import { HeadingHighlight } from "@/components/shared/heading-highlight"
import { faqItems } from "@/data/faqs"
import { homeFaq, pricingCopy } from "@/data/home"
import {
  type BillingCycle,
  type PricingPlanKey,
  PRICING_PLAN_ORDER,
  getPricingPlan,
} from "../../types/plan"

/* The same tone plates as the pricing cards on the landing page. */
const PLAN_PLATES = { free: "sky", starter: "yellow", professional: "lilac" } as const satisfies Record<PricingPlanKey, ToneName>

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

      <div className="mt-12 grid w-full max-w-[420px] gap-6 lg:mt-14 lg:max-w-none lg:grid-cols-3">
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
  const tone = tones[PLAN_PLATES[planKey]]
  const free = planKey === "free"
  const yearly = billingCycle === "yearly"
  const chargedLabel =
    planKey === "free"
      ? "Free"
      : yearly
        ? `£${plan.yearlyPrice} / yr`
        : `£${plan.monthlyPrice} / mo`

  return (
    <section className={cn(printClass, "flex min-w-0 flex-col p-3.5")} style={printStyle("#FFFFFF59", "#030A1CB3")}>
      <Plate tone={PLAN_PLATES[planKey]} className="flex h-38 flex-col justify-between p-5">
        <div className="relative flex items-start justify-between gap-3">
          <h3 className="text-[17px] font-semibold" style={{ color: tone.ink }}>
            {plan.name}
          </h3>
          {planKey === "professional" ? (
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1E40] px-2.5 py-1 text-xs font-semibold text-white">
              <StarIcon width={10} height={10} className="fill-current" aria-hidden />
              Most popular
            </p>
          ) : null}
        </div>

        <p className="relative flex items-baseline gap-1.5">
          <span className={cn(displayClass, "text-[64px] leading-none tracking-[-0.02em] tabular-nums")} style={{ color: tone.ink }}>
            <AnimatedPrice value={yearly ? plan.yearlyPrice : plan.monthlyPrice} />
          </span>
          <span
            key={billingCycle}
            className={cn(
              "text-base",
              cycleChanged &&
                "animate-in fade-in slide-in-from-bottom-1 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
            )}
            style={{ color: tone.sub }}
          >
            /{yearly ? "year" : "mo"}
          </span>
        </p>
      </Plate>

      <div className="flex grow flex-col px-2.5 pb-3 pt-5">
        <p className="pb-5 text-[15px] text-[#5B6477]">{plan.note}</p>

        <Link
          href={plan.href}
          className={cn(
            "flex h-12 items-center justify-center rounded-[10px] px-4 text-base font-semibold",
            free
              ? "bg-[#0B1E40] text-white [box-shadow:#FFFFFF38_0_1px_0_inset,#0B1E4059_0_8px_16px_-8px] transition-[filter] hover:brightness-125"
              : yellowButtonClass,
            focusRingClass,
          )}
        >
          {getPlanCtaLabel(planKey)}
        </Link>

        <dl className="mt-6 space-y-2.5 rounded-[4px] bg-white/70 px-4 py-3.5 text-[15px] leading-5 text-[#0B1E40] [box-shadow:#E6DCC6_0_0_0_1px_inset]">
          {plan.highlights.map((item) => (
            <div key={item.label} className="flex items-baseline justify-between gap-3">
              <dt className="text-[#5B6477]">{item.label}</dt>
              <dd className="shrink-0 font-semibold tabular-nums">{item.value}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 border-t border-[#E6DCC6] pt-2.5">
            <dt className="text-[#5B6477]">Charged</dt>
            <dd className="shrink-0 font-semibold tabular-nums">{chargedLabel}</dd>
          </div>
        </dl>

        <ul className="flex flex-col gap-3 pt-5 text-[#0B1E40]">
          {plan.features.map((feature) => (
            <li key={feature.title} className="flex items-start gap-2.5 text-[15px] leading-5">
              <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-0.75 shrink-0">
                <path d="M2.5 7.5l3 3 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{feature.title}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-7 text-center text-[13px] leading-5 text-[#5B6477]">
          <p>{planKey !== "free" && yearly ? pricingCopy.yearlyNote : plan.finePrint}</p>
          {plan.trialDays ? <p>{pricingCopy.trialNote}</p> : null}
        </div>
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
          <span
            className={cn(
              "ml-2 font-[family-name:var(--font-geist-mono)] text-xs font-normal",
              billingCycle === "yearly" ? "text-[#8A6A10]" : "text-[#FFD86B]",
            )}
          >
            2 months free
          </span>
        </>
      ),
    },
  ]

  return (
    <div role="group" aria-label="Billing cycle" className="relative flex gap-1 rounded-[10px] bg-white/6 p-1 [box-shadow:#FFFFFF24_0_0_0_1px_inset]">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={billingCycle === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-9.5 cursor-pointer items-center rounded-[7px] px-4 text-[15px] leading-4.5 transition-colors",
            billingCycle === option.value
              ? "bg-[#FBF8F1] font-semibold text-[#0B1E40]"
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

/** The questions in one framed card on cream, like the landing page. Native `details`, so answers are in the HTML. */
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

      <div className={cn(printClass, "w-full p-2 lg:max-w-175")} style={printStyle("#DDD3BC", "#5C4A2A40")}>
        {faqItems.map((item) => (
          <details
            key={item.id}
            name="pricing-faq"
            className="group relative rounded-[4px] border-b border-[#EFE8D8] last:border-b-0 open:border-transparent open:bg-[#BFDEFF] open:[box-shadow:#FFFFFFA6_0_1.5px_0_inset,#7FB0E8_0_0_0_1px_inset]"
          >
            <div className="hidden group-open:block">
              <Sand grain="light" />
            </div>
            <summary
              className={cn(
                "relative flex cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] px-4 py-5 text-[#0B1E40] focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden",
                focusRingClass,
              )}
            >
              <span className="text-[17px] font-semibold leading-6 sm:text-lg">{item.question}</span>
              <span aria-hidden className="text-2xl font-light leading-6">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="relative max-w-190 px-4 pb-6 text-base leading-6.5 text-[#27406E] sm:px-6">{item.answer}</p>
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
