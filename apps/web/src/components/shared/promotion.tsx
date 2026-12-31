import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { HotkeyLink } from "@/components/global/hotkey";
import { LiveDemo } from "@/components/global/demo";
import { PromoCard } from "@/components/landing/promo-card";
import { displayClass, yellowButtonClass } from "@/components/landing/shared";

/* The ui Button rounds itself as a squircle where supported; pin the site's 10px corner. */
const buttonClass =
  "h-12 w-full rounded-[10px] px-6 text-base font-semibold ring-0 [corner-shape:round] supports-[corner-shape:squircle]:rounded-[10px] sm:w-auto";

/** Shared bottom CTA for inner pages. */
export function Promotion({
  title,
  description,
  eyebrow = "Get started",
  action,
  label = "Start for free",
}: {
  title: ReactNode;
  description: ReactNode;
  /** Text on the folder tab. */
  eyebrow?: ReactNode;
  /** Extra content above the title. */
  action?: ReactNode;
  label?: string;
}) {
  return (
    <section className="min-w-0">
      <PromoCard tab={eyebrow}>
        <div className="flex flex-col items-center gap-5 text-center">
          {action ? <div className="text-sm text-[#EAF3FF]">{action}</div> : null}
          <h2 className={cn(displayClass, "max-w-3xl text-balance text-4xl leading-none tracking-[-0.025em] text-white sm:text-6xl")}>
            {title}
          </h2>
          <p className="max-w-2xl text-pretty text-base leading-7 text-[#EAF3FF] sm:text-lg">{description}</p>
          <div className="flex w-full flex-col items-stretch justify-center gap-3 pt-3 sm:w-auto sm:flex-row sm:items-center">
            <HotkeyLink
              variant="nav"
              className={cn(buttonClass, yellowButtonClass, "bg-none hover:text-[#2A1D00]")}
              kbdClassName="bg-[#2A1D00]/10 text-[#2A1D00]"
              label={label}
            />
            <LiveDemo
              variant="default"
              className={cn(buttonClass, "border border-white/60 bg-white/10 bg-none text-white shadow-none hover:bg-white/20 hover:text-white")}
            />
          </div>
        </div>
      </PromoCard>
    </section>
  );
}
