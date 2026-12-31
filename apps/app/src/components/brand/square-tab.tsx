import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Sand } from "./sand";
import type { Tone } from "./tones";

/** How far the tab reaches below the top line of the panel it opens into, covering that line. */
const OVERLAP = 4;

const SIZES = {
  md: { foot: 10, className: "h-14 rounded-t-lg px-5 pb-1 text-[17px]" },
  sm: { foot: 6, className: "h-7.5 rounded-t-md px-2.5 pb-1 text-[11.5px]" },
};

/**
 * The website's section tab: a short sheet with rounded top corners whose sides curve out into
 * the top line of the panel under it. Position it so its bottom sits 5.5px below the top of the
 * panel's border box (`top: 5.5 - height`), where its feet meet a 1.5px top border.
 */
export function SquareTab({
  tone,
  size = "md",
  className,
  children,
}: {
  tone: Pick<Tone, "fill" | "line" | "shine" | "grain" | "ink">;
  size?: keyof typeof SIZES;
  className?: string;
  children: ReactNode;
}) {
  const { foot, className: sizeClass } = SIZES[size];

  return (
    <div
      className={cn(
        "relative flex items-center whitespace-nowrap border-x-[1.5px] border-t-[1.5px] font-semibold",
        sizeClass,
        className,
      )}
      style={{
        backgroundColor: tone.fill,
        borderColor: tone.line,
        color: tone.ink,
        boxShadow: `rgb(255 255 255 / ${tone.shine}) 0 1.5px 0 inset`,
      }}
    >
      <Sand grain={tone.grain} />
      <span className="relative">{children}</span>
      <Foot size={foot} fill={tone.fill} line={tone.line} className="left-0 -translate-x-[calc(100%-2px)]" />
      <Foot size={foot} fill={tone.fill} line={tone.line} className="right-0 translate-x-[calc(100%-2px)] -scale-x-100" />
    </div>
  );
}

/** The curve at the bottom of one side. Drawn for the left side; mirrored for the right. */
function Foot({ size, fill, line, className }: { size: number; fill: string; line: string; className: string }) {
  const width = size + 2;
  const height = size + OVERLAP + 1;
  // Where the panel's top line runs through this box, and where the tab's side line is.
  const y = height - OVERLAP - 0.75;
  const x = size + 0.75;
  const curve = `M0 ${y}A${x} ${y} 0 0 0 ${x} 0`;

  return (
    <svg
      aria-hidden
      className={cn("pointer-events-none absolute bottom-0", className)}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
    >
      <path d={`${curve}H${width}V${height}H0Z`} fill={fill} />
      <path d={curve} stroke={line} strokeWidth="1.5" />
    </svg>
  );
}
