import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { HotkeyLink } from "@/components/global/hotkey";
import { LiveDemo } from "@/components/global/demo";
import { PromoCard } from "@/components/landing/promo-card";

const buttonClass = "h-12 w-full rounded-xl px-6 text-base font-semibold shadow-none ring-0 sm:w-auto";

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
          <h2 className="max-w-3xl text-balance text-3xl font-bold leading-tight text-white sm:text-5xl sm:leading-[1.05]">
            {title}
          </h2>
          <p className="max-w-2xl text-pretty text-base leading-7 text-[#EAF3FF] sm:text-lg">{description}</p>
          <div className="flex w-full flex-col items-stretch justify-center gap-3 pt-3 sm:w-auto sm:flex-row sm:items-center">
            <HotkeyLink
              variant="nav"
              className={cn(buttonClass, "bg-white text-[#0B1E40] hover:bg-white/90 hover:text-[#0B1E40]")}
              kbdClassName="bg-[#0B1E40]/10 text-[#0B1E40]"
              label={label}
            />
            <LiveDemo
              variant="default"
              className={cn(buttonClass, "border border-white/60 bg-white/10 bg-none text-white hover:bg-white/20 hover:text-white")}
            />
          </div>
        </div>
      </PromoCard>
    </section>
  );
}
