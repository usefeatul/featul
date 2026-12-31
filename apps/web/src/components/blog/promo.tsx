"use client";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { PageStack } from "@/components/landing/print";
import { Sand } from "@/components/landing/sand";
import { displayClass, focusRingClass, yellowButtonClass } from "@/components/landing/shared";

type PromoCardProps = {
  className?: string;
  title?: string;
  description?: string;
  ctaHref?: string;
  ctaLabel?: string;
  subtext?: string;
};

export function PromoCard({
  className,
  title = "Featul, Simplified",
  description = "Stop guessing. Get actionable feedback, understand what users need, iterate faster, and ship with confidence.",
  ctaHref = "https://app.featul.com",
  ctaLabel = "Sign up for Featul",
  subtext = "Free to start, no cc required",
}: PromoCardProps) {
  return (
    <div className={cn("w-full", className)}>
      <section className="relative overflow-clip border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] p-5 text-white [box-shadow:#FFFFFF59_0_1.5px_0_inset]">
        <Sand grain="mid" dunes="card" tone="#5AA2EE" />
        <div className="relative flex min-w-0 flex-col gap-3">
          <h3 className={cn(displayClass, "text-[28px] leading-none tracking-[-0.02em]")}>
            {title}
          </h3>
          <p className="text-sm leading-6 text-[#EAF3FF] wrap-break-word">
            {description}
          </p>
          <div>
            <Link
              href={ctaHref}
              className={cn(yellowButtonClass, "h-11 w-full rounded-[10px] px-4 text-sm", focusRingClass)}
            >
              {ctaLabel}
            </Link>
            <p className="mt-2.5 text-center text-xs text-[#EAF3FF]">
              {subtext}
            </p>
          </div>
        </div>
      </section>
      <PageStack />
    </div>
  );
}
