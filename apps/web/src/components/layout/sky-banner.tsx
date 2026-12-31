import type { ReactNode } from "react";
import { PromoCard } from "@/components/landing/promo-card";
import { cn } from "@featul/ui/lib/utils";
import { cardClass } from "@/components/landing/shared";

/** A framed-print mat around a screenshot or a grid of cards, like the landing page cards. */
export function SkyDashboardFrame({
  children,
  className,
  fill = false,
  "data-component": dataComponent,
}: {
  children: ReactNode;
  className?: string;
  fill?: boolean;
  "data-component"?: string;
}) {
  return (
    <div
      className={cn(fill ? "flex h-full w-full flex-col" : "w-full", className)}
      data-component={dataComponent}
    >
      <div
        className={cn(
          cardClass,
          "overflow-hidden",
          fill && "flex h-full flex-1 flex-col",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Bottom CTA card: the blue folder. */
export function SkyCtaFrame({
  children,
  className,
  "data-component": dataComponent,
}: {
  children: ReactNode;
  className?: string;
  "data-component"?: string;
}) {
  return (
    <PromoCard className={className} data-component={dataComponent}>
      {children}
    </PromoCard>
  );
}
