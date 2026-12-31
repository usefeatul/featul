import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Wordmark } from "@/components/home/wordmark";
import { APP_URL } from "@/config/auth";
import { landingClosing } from "@/data/landing";
import { LandingFooter } from "./footer";
import { PageStack } from "./print";
import { Sand } from "./sand";
import { displayClass, focusRingClass, sectionColumnClass, yellowButtonClass } from "./shared";

/** The last call to action on the cream under the FAQ, then the navy footer. */
export function LandingClosing() {
  return (
    <>
      <ClosingCard />
      <div className="relative border-t-[1.5px] border-[#3A5280] bg-[#0B1E40]">
        <Sand grain="dark" />
        <LandingFooter />
        <Wordmark />
      </div>
    </>
  );
}

function ClosingCard() {
  return (
    <section className="relative bg-[#F9F6EE] pb-28 pt-24 lg:pb-32 lg:pt-30">
      <Sand grain="light" />

      <div className={sectionColumnClass}>
        <div className="relative flex flex-col gap-10 border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] px-6 py-12 [box-shadow:#FFFFFF59_0_1.5px_0_inset] sm:px-12 lg:min-h-75 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:px-14 lg:py-12">
          <Sand grain="mid" dunes="card" tone="#5AA2EE" />

          <div className="relative flex flex-col gap-5">
            <h2 className={cn(displayClass, "text-5xl leading-none tracking-[-0.025em] text-white sm:text-6xl lg:text-[64px] lg:leading-[0.98]")}>
              {landingClosing.title[0]}
              <br />
              {landingClosing.title[1]}
            </h2>
            <p className="max-w-130 text-lg leading-7 text-[#EAF3FF]">{landingClosing.description}</p>
          </div>

          <div className="relative flex w-full flex-col gap-3.5 lg:w-100 lg:shrink-0">
            {/* Where their board will live once they sign up */}
            <p className="flex h-13.5 items-center truncate rounded-[10px] bg-white px-4 text-base [box-shadow:#05193C33_0_8px_20px_-10px]">
              <span className="font-semibold text-[#0B1E40]">yourcompany</span>
              <span className="text-[#7A8599]">.featul.com</span>
            </p>
            <Link
              href={APP_URL}
              data-sln-event="cta: start for free clicked"
              className={cn(yellowButtonClass, "h-13.5 rounded-[10px] text-base", focusRingClass)}
            >
              {landingClosing.cta}
            </Link>
          </div>
        </div>

        <PageStack />
      </div>
    </section>
  );
}
