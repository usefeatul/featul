import type { ReactNode } from "react";
import { PromoCard } from "@/components/landing/promo-card";
import { cn } from "@featul/ui/lib/utils";

/** Product screenshot window, framed like the one in the landing hero. */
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
          "overflow-hidden rounded-[18px] border-[5px] border-white/50 bg-card [box-shadow:#05193C26_0_2px_6px,#05193C40_0_24px_60px]",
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
