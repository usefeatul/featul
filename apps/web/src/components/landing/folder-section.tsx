import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { FolderTab, type TAB_COLORS } from "./folder-tab";
import { Sand } from "./sand";
import { columnClass } from "./shared";

/** Calm, light versions of the folder colours, for whole sections of reading. */
const surfaces = {
  cream: { bg: "#F9F6EE", line: "#DDD3BC", dune: "#EBE3D0" },
  sky: { bg: "#E3F0FF", line: "#7FB0E8", dune: "#CBE2FD" },
  apricot: { bg: "#FFE9DC", line: "#E2976A", dune: "#FFD9C2" },
  mint: { bg: "#E2F7ED", line: "#68BF97", dune: "#C9EEDC" },
  lilac: { bg: "#EEEAFE", line: "#9A87DF", dune: "#DED7FC" },
  yellow: { bg: "#FFF3CF", line: "#D4A526", dune: "#FFE9A6" },
} satisfies Record<string, { bg: string; line: string; dune: string }>;

export type SectionSurface = keyof typeof surfaces;

/**
 * A full-width page section with a folder tab on its top edge, like the landing page's sections.
 * The tab sits over the bottom of whatever is above and lines up with the content column.
 */
export function FolderSection({
  label,
  surface = "cream",
  id,
  children,
  className,
  contentClassName,
  "data-component": dataComponent,
}: {
  /** Short name of the section, shown on the tab. */
  label: ReactNode;
  /** Alternate these between neighbouring sections so each folder edge reads clearly. */
  surface?: SectionSurface;
  id?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  "data-component"?: string;
}) {
  const colors = surfaces[surface];
  const tab = surface as keyof typeof TAB_COLORS;

  return (
    <section
      id={id}
      data-component={dataComponent}
      data-folder-section
      className={cn("relative scroll-mt-40 border-t-[1.5px] [box-shadow:#FFFFFF_0_1.5px_0_inset]", className)}
      style={{ backgroundColor: colors.bg, borderColor: colors.line }}
    >
      <Sand grain="light" dunes="faq" tone={colors.dune} size="max(100%, 1440px) 100%" />

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[-63.5px]">
        <div className={cn(columnClass, "flex text-[#0B1E40]")}>
          <FolderTab
            color={tab}
            surfaceColor={colors.bg}
            lineColor={colors.line}
            className="relative -mx-3.5 pb-1"
          >
            <span className="relative whitespace-nowrap text-base font-semibold">{label}</span>
          </FolderTab>
        </div>
      </div>

      <div className={cn(columnClass, "pb-24 pt-14 sm:pb-28 sm:pt-16", contentClassName)}>{children}</div>
    </section>
  );
}
