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
import { FolderTab, type TAB_COLORS } from "./folder-tab";
import { Sand } from "./sand";
import { columnClass, displayClass, focusRingClass } from "./shared";

const themes: Record<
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
};

const cycles: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly · 2 months free" },
];

export function LandingPricing() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <section id="pricing" className="relative scroll-mt-19 overflow-clip bg-[#0B1E40] pb-40 pt-20 lg:pt-26">
      <Sand grain="dark" dunes="pricing" tone="#17335F" size="max(100%, 1440px) 1100px" position="50% 0%" />

      <div className={cn(columnClass, "flex flex-col items-center")}>
        <div className="flex flex-col items-center gap-6 pb-28">
          <h2 className={cn(displayClass, "text-balance text-center text-5xl leading-none tracking-tight text-white sm:text-6xl lg:text-[80px] lg:leading-20.5")}>
            {landingPricing.title}
          </h2>
          <div role="group" aria-label="Billing cycle" className="flex gap-1 rounded-full bg-white/10 p-1.25">
            {cycles.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={cycle === option.value}
                onClick={() => setCycle(option.value)}
                className={cn(
                  "rounded-full px-5 py-2.5 text-[15px] leading-4.5 transition-colors",
                  cycle === option.value ? "bg-white font-semibold text-[#0B1E40]" : "font-medium text-[#D6E4FA] hover:text-white",
                  focusRingClass,
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid w-full max-w-[420px] gap-x-7.5 gap-y-24 lg:max-w-none lg:grid-cols-3">
          {PRICING_PLAN_ORDER.map((key) => {
            const plan = PRICING_PLANS[key];
            const copy = landingPricing.plans[key];
            const theme = themes[key];
            const yearly = cycle === "yearly";

            return (
              <div key={key} className={cn("relative flex flex-col rounded-3xl p-7 xl:p-9", theme.card)}>
                <Sand grain="light" />
                <h3 className="absolute left-7 top-[-63.5px] text-[#0B1E40]">
                  <FolderTab color={theme.tab} width={theme.tabWidth} className="relative">
                    <span className="relative text-[17px] font-semibold">{plan.name}</span>
                  </FolderTab>
                </h3>

                <p className="relative flex items-baseline gap-1.5">
                  <span className={cn(displayClass, "text-[80px] leading-21 text-[#0B1E40]")}>
                    £{yearly ? plan.yearlyPrice : plan.monthlyPrice}
                  </span>
                  <span className={cn("text-[17px]", theme.muted)}>/ {yearly ? "year" : "month"}</span>
                </p>
                <p className={cn("relative pb-6 text-base", theme.muted)}>{copy.note}</p>

                <Link
                  href={plan.href}
                  data-sln-event={`cta: pricing ${key} clicked`}
                  className={cn(
                    "relative flex h-14 items-center justify-center rounded-[14px] text-base font-semibold transition-transform hover:-translate-y-px motion-reduce:transform-none",
                    theme.button,
                    focusRingClass,
                  )}
                >
                  {copy.cta}
                </Link>

                <ul className="relative flex flex-col pt-5">
                  {copy.bullets.map((bullet) => (
                    <li key={bullet} className="border-b border-[#0B1E4024] py-3.25 text-[15px] leading-5 text-[#0B1E40] last:border-b-0">
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
