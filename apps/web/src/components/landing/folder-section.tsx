import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Sand } from "./sand";
import { columnClass } from "./shared";
import { SquareTab } from "./square-tab";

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
 * A full-width page section with a square tab on its top edge, like the landing page's sections.
 * The tab rises into whatever is above and lines up with the content column.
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

  return (
    <section
      id={id}
      data-component={dataComponent}
      data-folder-section
      className={cn("relative scroll-mt-40 border-t-[1.5px] [box-shadow:#FFFFFF_0_1.5px_0_inset]", className)}
      style={{ backgroundColor: colors.bg, borderColor: colors.line }}
    >
      <Sand grain="light" dunes="faq" tone={colors.dune} size="max(100%, 1440px) 100%" />

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[-52px]">
        <div className={columnClass}>
          <SquareTab fill={colors.bg} line={colors.line} className="w-fit max-w-full">
            {label}
          </SquareTab>
        </div>
      </div>

      <div className={cn(columnClass, "pb-24 pt-14 sm:pb-28 sm:pt-16", contentClassName)}>{children}</div>
    </section>
  );
}
