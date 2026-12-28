"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";

/** How far the tab reaches below its baseline, covering the edge of the card it sits on. */
const OVERLAP = 4;

/**
 * Fades in the ends of the feet. The browser can round the tab and the card under it to
 * different pixels, which shows as a step in the outline where the curve begins.
 */
const feather = (size: number) =>
  `linear-gradient(to right, transparent, #000 ${size}px, #000 calc(100% - ${size}px), transparent)`;

/** How far the sides lean in, and how round the two top corners are. */
type Corners = { slant: number; leftRadius: number; rightRadius: number };

const CORNERS: Corners = { slant: 7, leftRadius: 12, rightRadius: 26 };

/** Folder-tab outline, open at the bottom. `flare` curves the feet out into the card. */
function outline(width: number, height: number, flare: number, { slant, leftRadius, rightRadius }: Corners) {
  const k = 0.55;
  const left = flare;
  const right = flare + width;
  const straight = height - flare;
  const lx = left + slant;
  const rx = right - slant;

  return [
    `M0 ${height}`,
    flare ? `C${flare * k} ${height} ${left} ${height - flare * (1 - k)} ${left} ${height - flare}` : "",
    `L${lx - slant * (leftRadius / straight)} ${leftRadius}`,
    `C${lx} ${leftRadius * (1 - k)} ${lx + leftRadius * (1 - k)} 0 ${lx + leftRadius} 0`,
    `L${rx - rightRadius} 0`,
    `C${rx - rightRadius * (1 - k)} 0 ${rx} ${rightRadius * (1 - k)} ${rx + slant * (rightRadius / straight)} ${rightRadius}`,
    `L${right} ${height - flare}`,
    flare ? `C${right} ${height - flare * (1 - k)} ${right + flare * k} ${height} ${right + flare} ${height}` : "",
  ].join(" ");
}

export type FolderTabColor = {
  fill: string;
  line: string;
  /** Opacity of the white shine just inside the outline. */
  shine: number;
  grain: "light" | "mid";
};

export const TAB_COLORS = {
  blue: { fill: "#2F7BD8", line: "#79B3F7", shine: 0.22, grain: "mid" },
  sky: { fill: "#BFDEFF", line: "#7FB0E8", shine: 0.7, grain: "light" },
  apricot: { fill: "#FFC6A1", line: "#E2976A", shine: 0.55, grain: "light" },
  mint: { fill: "#ABE8CB", line: "#68BF97", shine: 0.55, grain: "light" },
  lilac: { fill: "#CDC0FA", line: "#9A87DF", shine: 0.55, grain: "light" },
  yellow: { fill: "#FFD86B", line: "#D4A526", shine: 0.55, grain: "light" },
  cream: { fill: "#F9F6EE", line: "#DDD3BC", shine: 0.9, grain: "light" },
} satisfies Record<string, FolderTabColor>;

export function FolderTab({
  color,
  width: fixedWidth,
  surfaceColor,
  lineColor,
  height = 62,
  flare = 14,
  corners = CORNERS,
  className,
  children,
}: {
  color: keyof typeof TAB_COLORS;
  /** Left out, the tab is as wide as its label needs. */
  width?: number;
  /** Override the tab colour so it matches a lighter section under it. */
  surfaceColor?: string;
  lineColor?: string;
  height?: number;
  flare?: number;
  /** Small tabs need gentler corners than the full-size one. */
  corners?: Corners;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const preset = TAB_COLORS[color];
  const { shine, grain } = preset;
  const fill = surfaceColor ?? preset.fill;
  const line = lineColor ?? preset.line;
  const contentRef = useRef<HTMLSpanElement>(null);
  const [measured, setMeasured] = useState<number>();

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (fixedWidth !== undefined || !node) return;
    const measure = () => setMeasured(Math.ceil(node.offsetWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [fixedWidth]);

  // Room for the slanted sides and some air around the label.
  const width = fixedWidth ?? Math.max(180, (measured ?? 120) + 72);
  const path = outline(width, height, flare, corners);
  const fullWidth = width + flare * 2;
  const fullHeight = height + (flare ? OVERLAP : 0);
  const shape = `${path} L${fullWidth - (flare ? 0 : flare)} ${fullHeight} L0 ${fullHeight} Z`;

  return (
    <div
      className={cn("flex items-center justify-center gap-2.5", className)}
      style={{ width: fullWidth, height: fullHeight }}
    >
      <svg
        aria-hidden
        className="absolute left-0 top-0"
        style={flare ? { maskImage: feather(Math.min(8, flare - 5)) } : undefined}
        width={fullWidth}
        height={fullHeight}
        viewBox={`0 0 ${fullWidth} ${fullHeight}`}
      >
        <defs>
          <clipPath id={`${id}clip`}>
            <path d={shape} />
          </clipPath>
          <pattern id={`${id}grain`} width="200" height="200" patternUnits="userSpaceOnUse">
            <image href={`/brand/grain-${grain}.webp`} width="200" height="200" />
          </pattern>
        </defs>
        <path d={shape} fill={fill} />
        <path d={shape} fill={`url(#${id}grain)`} />
        <g clipPath={`url(#${id}clip)`} fill="none">
          <path d={path} stroke="#fff" strokeOpacity={shine} strokeWidth="6" />
          <path d={path} stroke={line} strokeWidth="3" />
        </g>
      </svg>
      {fixedWidth === undefined ? (
        <span ref={contentRef} className="relative flex w-max items-center gap-2.5">
          {children}
        </span>
      ) : (
        children
      )}
    </div>
  );
}
