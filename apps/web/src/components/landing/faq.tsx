import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { landingFaqs, landingFaqTitle } from "@/data/landing";
import { printClass, printStyle } from "./print";
import { Sand } from "./sand";
import {
  displayClass,
  focusRingClass,
  frameColumnClass,
  sectionColumnClass,
  tabColumnClass,
} from "./shared";
import { SquareTab } from "./square-tab";

/**
 * The questions in one framed card on cream; the open one sits on a sky plate. Native `details`,
 * so it works without JavaScript.
 */
export function LandingFaq() {
  return (
    <section
      id="faq"
      className="relative scroll-mt-35 border-t-[1.5px] border-[#DDD3BC] bg-[#F9F6EE] [box-shadow:#FFFFFF_0_1.5px_0_inset]"
    >
      <Sand grain="light" dunes="faq" tone="#EBE3D0" size="max(100%, 1440px) 100%" />

      <div className="pointer-events-none absolute inset-x-0 top-[-52px]">
        <div className={frameColumnClass}>
          <SquareTab tone="cream" className={cn("pointer-events-auto w-fit", tabColumnClass[0])}>
            FAQ
          </SquareTab>
        </div>
      </div>

      <div className={cn(sectionColumnClass, "flex flex-col gap-10 pt-20 lg:gap-14 lg:pt-24")}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className={cn(displayClass, "text-5xl leading-none tracking-[-0.025em] text-[#0B1E40] sm:text-6xl lg:text-7xl lg:leading-18")}>
            {landingFaqTitle[0]}
            <br />
            {landingFaqTitle[1]}
          </h2>
          <div className="pb-1 lg:w-100 lg:shrink-0">
            <Link
              href="/docs"
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-sm text-[17px] font-semibold text-[#0B1E40] underline decoration-[1.5px] underline-offset-[5px]",
                focusRingClass,
              )}
            >
              More answers in the docs
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>

        <div className={cn(printClass, "flex flex-col p-2")} style={printStyle("#DDD3BC", "#5C4A2A40")}>
          {landingFaqs.map((item, index) => (
            <details
              key={item.id}
              name="landing-faq"
              open={index === 0}
              className="group relative rounded-[4px] border-b border-[#EFE8D8] last:border-b-0 open:border-transparent open:bg-[#BFDEFF] open:[box-shadow:#FFFFFFA6_0_1.5px_0_inset,#7FB0E8_0_0_0_1px_inset]"
            >
              <div className="hidden group-open:block">
                <Sand grain="light" />
              </div>
              <summary
                className={cn(
                  "relative flex cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] px-4 py-5 focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden",
                  focusRingClass,
                )}
              >
                <span className="text-[17px] font-semibold leading-6 text-[#0B1E40] sm:text-lg">{item.question}</span>
                <span aria-hidden className="text-2xl font-light leading-6 text-[#0B1E40]">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <p className="relative max-w-190 px-4 pb-6 text-base leading-6.5 text-[#27406E] sm:px-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
