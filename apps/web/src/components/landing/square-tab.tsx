import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Sand } from "./sand";

/** How far the tab reaches below the top edge of its section, covering that edge. */
const OVERLAP = 4;
/** Radius of the curve where each side of the tab runs into the section's top line. */
const FOOT = 10;

export const SQUARE_TAB_TONES = {
  sky: { fill: "#BFDEFF", line: "#7FB0E8", shine: 0.7, grain: "light", ink: "#0B1E40" },
  apricot: { fill: "#FFC6A1", line: "#E2976A", shine: 0.6, grain: "light", ink: "#3A1705" },
  mint: { fill: "#ABE8CB", line: "#68BF97", shine: 0.6, grain: "light", ink: "#06301F" },
  lilac: { fill: "#CDC0FA", line: "#9A87DF", shine: 0.6, grain: "light", ink: "#1F1450" },
  navy: { fill: "#0B1E40", line: "#3A5280", shine: 0.18, grain: "dark", ink: "#FFFFFF" },
  cream: { fill: "#F9F6EE", line: "#DDD3BC", shine: 1, grain: "light", ink: "#0B1E40" },
} satisfies Record<string, { fill: string; line: string; shine: number; grain: "light" | "dark"; ink: string }>;

export type SquareTabTone = keyof typeof SQUARE_TAB_TONES;

/**
 * The one-word tab on top of a landing section: a short sheet with rounded top corners whose
 * sides curve out into the section's top line. Place it so its bottom sits {@link OVERLAP}px
 * below that line, for example with `top-[-52px]` inside the section.
 */
export function SquareTab({
  tone = "cream",
  fill,
  line,
  className,
  children,
}: {
  tone?: SquareTabTone;
  /** Override the tone's fill and outline, to match a section of another colour. */
  fill?: string;
  line?: string;
  className?: string;
  children: ReactNode;
}) {
  const colors = { ...SQUARE_TAB_TONES[tone], ...(fill ? { fill } : {}), ...(line ? { line } : {}) };

  return (
    <div
      className={cn(
        "relative flex h-14 items-center whitespace-nowrap rounded-t-lg border-x-[1.5px] border-t-[1.5px] px-5 pb-1 text-[17px] font-semibold leading-5",
        className,
      )}
      style={{
        backgroundColor: colors.fill,
        borderColor: colors.line,
        color: colors.ink,
        boxShadow: `rgb(255 255 255 / ${colors.shine}) 0 1.5px 0 inset`,
      }}
    >
      <Sand grain={colors.grain} />
      <span className="relative">{children}</span>
      <Foot fill={colors.fill} line={colors.line} className="left-[-11.5px]" />
      <Foot fill={colors.fill} line={colors.line} className="right-[-11.5px] -scale-x-100" />
    </div>
  );
}

/** The curve at the bottom of one side. Drawn for the left side; mirrored for the right. */
function Foot({ fill, line, className }: { fill: string; line: string; className: string }) {
  const height = FOOT + OVERLAP + 1;
  // Where the section's top line runs through this box, and where the tab's side line is.
  const y = height - OVERLAP - 0.75;
  const x = FOOT + 0.75;
  const curve = `M0 ${y}A${x} ${y} 0 0 0 ${x} 0`;

  return (
    <svg
      aria-hidden
      className={cn("pointer-events-none absolute bottom-0", className)}
      width={FOOT + 2}
      height={height}
      viewBox={`0 0 ${FOOT + 2} ${height}`}
      fill="none"
    >
      <path d={`${curve}H${FOOT + 2}V${height}H0Z`} fill={fill} />
      <path d={curve} stroke={line} strokeWidth="1.5" />
    </svg>
  );
}
