import { cn } from "@featul/ui/lib/utils";
import { landingFaqs, landingFaqTitle } from "@/data/landing";
import { FolderTab } from "./folder-tab";
import { Sand } from "./sand";
import { columnClass, displayClass, focusRingClass } from "./shared";

/** Underlined questions on cream; native `details`, so it works without JavaScript. */
export function LandingFaq() {
  return (
    <section
      id="faq"
      className="relative scroll-mt-35 border-t-[1.5px] border-[#DDD3BC] bg-[#F9F6EE] [box-shadow:#FFFFFF_0_1.5px_0_inset]"
    >
      <Sand grain="light" dunes="faq" tone="#EBE3D0" size="max(100%, 1440px) 100%" />

      <div className="pointer-events-none absolute inset-x-0 top-[-63.5px]">
        <div className={cn(columnClass, "flex text-[#0B1E40]")}>
          <FolderTab color="cream" width={200} className="pointer-events-auto relative -mx-3.5 pb-1">
            <span className="relative text-[17px] font-semibold">Questions</span>
          </FolderTab>
        </div>
      </div>

      <div className={cn(columnClass, "flex flex-col gap-10 pb-28 pt-16 lg:flex-row lg:items-start lg:justify-between lg:pb-36 lg:pt-24")}>
        <h2 className={cn(displayClass, "shrink-0 text-5xl leading-none tracking-[-0.022em] text-[#0B1E40] sm:text-6xl lg:w-100 lg:text-7xl lg:leading-18.5")}>
          {landingFaqTitle[0]}
          <br />
          {landingFaqTitle[1]}
        </h2>

        <div className="w-full lg:max-w-175">
          {landingFaqs.map((item, index) => (
            <details key={item.id} name="landing-faq" open={index === 0} className="group border-b border-[#0B1E4026]">
              <summary
                className={cn(
                  "flex cursor-pointer list-none items-center justify-between gap-6 py-7 group-first:pt-0 [&::-webkit-details-marker]:hidden",
                  focusRingClass,
                )}
              >
                <span className="font-[family-name:var(--font-bricolage)] text-[22px] font-semibold leading-8 text-[#0B1E40] [font-variation-settings:'wdth'_85,'opsz'_48] sm:text-[26px]">
                  {item.question}
                </span>
                <span aria-hidden className="text-[32px] font-light leading-8 text-[#0B1E40]">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <p className="max-w-160 pb-7.5 text-[17px] leading-7 text-[#4A5670]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
