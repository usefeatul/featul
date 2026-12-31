import type { CSSProperties, ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { PageStack } from "./print";
import { Sand } from "./sand";

/** Inside the blue folder the theme flips: white text, white primary buttons. */
const blueFolderVars = {
  "--foreground": "#ffffff",
  "--accent": "#eaf3ff",
  "--muted-foreground": "#eaf3ff",
  "--primary": "#ffffff",
  "--primary-foreground": "#0b1e40",
  "--border": "#ffffff55",
} as CSSProperties;

/**
 * The blue call-to-action at the bottom of inner pages: a square card with sheets of colour
 * under it, like the landing page's closing card. `tab` shows as a small label inside.
 */
export function PromoCard({
  tab,
  children,
  className,
  "data-component": dataComponent,
}: {
  tab?: ReactNode;
  children: ReactNode;
  className?: string;
  "data-component"?: string;
}) {
  return (
    <div className={cn("relative w-full", className)} data-component={dataComponent}>
      <div
        className="relative overflow-clip border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] text-white [box-shadow:#FFFFFF59_0_1.5px_0_inset]"
        style={blueFolderVars}
      >
        <Sand grain="mid" dunes="card" tone="#5AA2EE" />
        <div className="relative px-6 py-10 sm:px-12 sm:py-14">
          {tab ? (
            <p className="mb-4 font-[family-name:var(--font-geist-mono)] text-[13px] uppercase tracking-[0.08em] text-[#D6E8FF]">{tab}</p>
          ) : null}
          {children}
        </div>
      </div>
      <PageStack />
    </div>
  );
}
