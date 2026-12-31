"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { landingPricing } from "@/data/landing";
import {
  PRICING_PLANS,
  PRICING_PLAN_ORDER,
  type BillingCycle,
  type PricingPlanKey,
} from "@/types/plan";
import { Plate, printClass, printStyle } from "./print";
import { Sand } from "./sand";
import {
  displayClass,
  focusRingClass,
  frameColumnClass,
  sectionColumnClass,
  tabColumnClass,
  yellowButtonClass,
} from "./shared";
import { SquareTab } from "./square-tab";
import { tones } from "./tones";

const plates = { free: "sky", starter: "yellow", professional: "lilac" } as const satisfies Record<PricingPlanKey, string>;

const cycles: { value: BillingCycle; label: string; note?: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", note: "2 months free" },
];

/** Navy section with the three plans as framed prints. */
export function LandingPricing() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [first, second] = landingPricing.title.split(/(?<=\.) /);

  return (
    <section id="pricing" className="relative scroll-mt-19 border-t-[1.5px] border-[#3A5280] bg-[#0B1E40] [box-shadow:#FFFFFF2E_0_1.5px_0_inset]">
      <Sand grain="dark" dunes="pricing" tone="#17335F" size="max(100%, 1440px) 1100px" position="50% 0%" />

      <div className="pointer-events-none absolute inset-x-0 top-[-52px]">
        <div className={frameColumnClass}>
          <SquareTab tone="navy" className={cn("pointer-events-auto w-fit", tabColumnClass[4])}>
            Pricing
          </SquareTab>
        </div>
      </div>

      <div className={cn(sectionColumnClass, "flex flex-col gap-12 pb-28 pt-20 lg:gap-14 lg:pt-24")}>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 className={cn(displayClass, "text-5xl leading-none tracking-[-0.025em] text-white sm:text-6xl lg:text-7xl lg:leading-18")}>
            {first}
            {second ? (
              <>
                <br />
                {second}
              </>
            ) : null}
          </h2>
          <div
            role="group"
            aria-label="Billing cycle"
            className="flex gap-1 self-start rounded-[10px] bg-white/6 p-1 [box-shadow:#FFFFFF24_0_0_0_1px_inset] lg:self-auto"
          >
            {cycles.map((option) => {
              const selected = cycle === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCycle(option.value)}
                  className={cn(
                    "flex h-9.5 items-center gap-2 rounded-[7px] px-4 text-[15px] transition-colors",
                    selected ? "bg-[#FBF8F1] font-semibold text-[#0B1E40]" : "font-medium text-[#D6E4FA] hover:text-white",
                    focusRingClass,
                  )}
                >
                  {option.label}
                  {option.note ? (
                    <span className={cn("font-[family-name:var(--font-geist-mono)] text-xs", selected ? "text-[#8A6A10]" : "text-[#FFD86B]")}>
                      {option.note}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-[420px] gap-6 lg:max-w-none lg:grid-cols-3">
          {PRICING_PLAN_ORDER.map((key) => {
            const plan = PRICING_PLANS[key];
            const copy = landingPricing.plans[key];
            const tone = tones[plates[key]];
            const free = plan.monthlyPrice === 0;
            const yearly = cycle === "yearly";

            return (
              <div key={key} className={cn(printClass, "flex flex-col p-3.5")} style={printStyle("#FFFFFF59", "#030A1CB3")}>
                <Plate tone={plates[key]} className="flex h-38 flex-col justify-between p-5">
                  <h3 className="relative text-[17px] font-semibold" style={{ color: tone.ink }}>
                    {plan.name}
                  </h3>
                  <p className="relative flex items-baseline gap-1.5">
                    <span className={cn(displayClass, "text-[64px] leading-none tracking-[-0.02em]")} style={{ color: tone.ink }}>
                      £{yearly ? plan.yearlyPrice : plan.monthlyPrice}
                    </span>
                    <span className="text-base" style={{ color: tone.sub }}>
                      {free ? "forever" : `/ ${yearly ? "year" : "month"}`}
                    </span>
                  </p>
                </Plate>

                <div className="flex grow flex-col px-2.5 pb-3 pt-5">
                  <p className="text-[15px] text-[#5B6477]">{copy.note}</p>
                  <ul className="flex grow flex-col gap-3 pb-6 pt-4">
                    {copy.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5 text-[15px] leading-5 text-[#0B1E40]">
                        <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-0.75 shrink-0">
                          <path d="M2.5 7.5l3 3 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.href}
                    data-sln-event={`cta: pricing ${key} clicked`}
                    className={cn(
                      "flex h-12 items-center justify-center rounded-[10px] text-base font-semibold",
                      free
                        ? "bg-[#0B1E40] text-white [box-shadow:#FFFFFF38_0_1px_0_inset,#0B1E4059_0_8px_16px_-8px] transition-[filter] hover:brightness-125"
                        : yellowButtonClass,
                      focusRingClass,
                    )}
                  >
                    {copy.cta}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
