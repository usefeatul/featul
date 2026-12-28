import type { CSSProperties, ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { FolderTab } from "./folder-tab";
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

/** The blue call-to-action folder used at the bottom of inner pages. */
export function PromoCard({
  tab = "Get started",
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
      <div className="relative z-10 -mb-1 ml-3 flex max-w-full overflow-hidden text-white sm:ml-6">
        <FolderTab color="blue" className="relative pb-1">
          <span className="relative whitespace-nowrap text-base font-semibold">{tab}</span>
        </FolderTab>
      </div>
      <div
        className="relative overflow-clip rounded-[28px] border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] text-white [box-shadow:#FFFFFF59_0_1.5px_0_inset,#061E3C40_0_24px_60px]"
        style={blueFolderVars}
      >
        <Sand grain="mid" dunes="card" tone="#5AA2EE" />
        <div className="relative px-6 py-10 sm:px-12 sm:py-14">{children}</div>
      </div>
    </div>
  );
}
