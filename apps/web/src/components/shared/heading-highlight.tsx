import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";

export const headingHighlightClass =
  "box-decoration-clone underline decoration-current/35 decoration-4 underline-offset-[6px]";

export const marketingDisplayHeadingClass =
  "font-heading text-balance text-[2rem] font-semibold leading-[1.15] tracking-tight text-foreground sm:text-4xl sm:leading-tight lg:text-[2.75rem]";

export const marketingLeadClass =
  "mt-4 max-w-xl text-base font-light leading-relaxed text-accent sm:mt-6 sm:text-lg";

export function HeadingHighlight({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn(headingHighlightClass, className)}>{children}</span>;
}
