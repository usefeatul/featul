import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Wordmark } from "@/components/home/wordmark";
import { APP_URL } from "@/config/auth";
import { landingClosing } from "@/data/landing";
import { FolderTab } from "./folder-tab";
import { LandingFooter } from "./footer";
import { Sand } from "./sand";
import { focusRingClass } from "./shared";

/** The last call to action, straddling the cream FAQ above and the navy footer below. */
export function LandingClosing() {
  return (
    <div className="relative bg-[#0B1E40]">
      <Sand grain="dark" />
      <ClosingCard />
      <LandingFooter />
      <Wordmark />
    </div>
  );
}

function ClosingCard() {
  return (
    <section className="relative px-3 sm:px-4">
      <div aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[#F9F6EE]">
        <Sand grain="light" />
      </div>

      <div className="relative mx-auto flex max-w-[1296px] flex-col items-center justify-center gap-7 rounded-[28px] border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] px-6 py-20 text-center [box-shadow:#FFFFFF59_0_1.5px_0_inset,#061E3C40_0_30px_80px] sm:rounded-[32px] lg:h-162 lg:py-0">
        <Sand grain="mid" dunes="card" tone="#5AA2EE" />

        <div aria-hidden className="absolute left-4 top-[-63.5px] text-white sm:left-15.5">
          <FolderTab color="blue" width={200} className="relative pb-1">
            <span className="relative text-[17px] font-semibold">{landingClosing.tab}</span>
          </FolderTab>
        </div>

        <div aria-hidden className="relative flex h-21 w-19 flex-col items-center justify-center gap-1 rounded-[22px] bg-white [box-shadow:#061E3C40_0_8px_24px]">
          <svg width="28" height="18" viewBox="0 0 56 36" fill="none">
            <path d="M8 29L28 9L48 29" stroke="#2F7BD8" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-[family-name:var(--font-inter-tight)] text-[32px] font-bold leading-8.5 text-[#0E1726]">1</span>
        </div>

        <h2 className="relative font-[family-name:var(--font-inter-tight)] text-5xl font-semibold leading-none tracking-[-0.04em] text-white sm:text-[72px] sm:leading-18.5">
          {landingClosing.title[0]}
          <br />
          {landingClosing.title[1]}
        </h2>
        <p className="relative max-w-115 text-lg leading-7 text-[#EAF3FF]">{landingClosing.description}</p>

        <div className="relative pt-2">
          <Link
            href={APP_URL}
            data-sln-event="cta: start for free clicked"
            className={cn(
              "inline-flex h-13 items-center gap-2 rounded-xl bg-white pl-6 pr-5.5 text-base font-semibold text-[#0E1726] transition-transform hover:-translate-y-px motion-reduce:transform-none",
              focusRingClass,
            )}
          >
            {landingClosing.cta}
            <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
