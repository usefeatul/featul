/** Building blocks shared by the integration and use case pages. */

import type { ReactNode } from "react";
import { displayClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

/** The landing page's card colours, used for icon tiles and number chips. */
export const tileClasses = [
  "border-[#7FB0E8] bg-[#BFDEFF] text-[#0B1E40]",
  "border-[#E2976A] bg-[#FFC6A1] text-[#3A1705]",
  "border-[#68BF97] bg-[#ABE8CB] text-[#06301F]",
  "border-[#9A87DF] bg-[#CDC0FA] text-[#1F1450]",
  "border-[#D4A526] bg-[#FFD86B] text-[#2A1D00]",
] as const;

export function tileClass(index: number) {
  return tileClasses[index % tileClasses.length];
}

export const sectionTitleClass = cn(
  displayClass,
  "text-balance text-4xl leading-[1.02] tracking-[-0.02em] text-foreground sm:text-5xl",
);

export function SectionHeading({
  title,
  description,
  aside,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Sits level with the title, on the right. */
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className={sectionTitleClass}>{title}</h2>
        {aside}
      </div>
      {description ? (
        <p className="mt-4 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-lg bg-white/70 px-3 py-1.5 text-sm font-semibold text-[#0B1E40] [box-shadow:#DDD3BC_0_0_0_1px_inset]">
      {children}
    </span>
  );
}
