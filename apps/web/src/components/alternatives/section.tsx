import type { ReactNode } from "react";
import { displayClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

/** Coloured tiles, used in turn for numbers and icons. */
export const tileClasses = [
  "border-[#7FB0E8] bg-[#BFDEFF] text-[#0B1E40]",
  "border-[#E2976A] bg-[#FFC6A1] text-[#3A1705]",
  "border-[#68BF97] bg-[#ABE8CB] text-[#06301F]",
  "border-[#9A87DF] bg-[#CDC0FA] text-[#1F1450]",
];

export const tileClass =
  "flex size-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] text-base font-semibold";

export const leadClass =
  "max-w-3xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8";

export const textLinkClass =
  "font-medium text-primary underline-offset-4 hover:underline";

export function SectionHeading({
  title,
  lead,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <h2
        className={cn(
          displayClass,
          "max-w-3xl text-balance text-3xl leading-[1.08] tracking-[-0.02em] text-foreground sm:text-4xl lg:text-5xl",
        )}
      >
        {title}
      </h2>
      {lead ? <p className={leadClass}>{lead}</p> : null}
    </div>
  );
}
