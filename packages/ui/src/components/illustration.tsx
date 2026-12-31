import type { ReactNode } from "react";

import { cn } from "@featul/ui/lib/utils";

/**
 * Isometric line illustrations for empty states. They draw in `currentColor`; `--illo-face`
 * is the fill of the faces turned to the viewer and should match the surface behind them.
 */

const FACE = "var(--illo-face, var(--background))";
const SIDE = "color-mix(in oklab, currentColor 38%, var(--illo-face, var(--background)))";
const STROKE = 2;

const LINE = {
  stroke: "currentColor",
  strokeWidth: STROKE,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** Rounded rectangle as path data. */
function box(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

/** Maps flat drawings onto the three isometric planes, with (x, y) as the local origin. */
const floor = (x: number, y: number) => `matrix(0.866 0.5 -0.866 0.5 ${x} ${y})`;
const leftWall = (x: number, y: number) => `matrix(0.866 0.5 0 1 ${x} ${y})`;
const rightWall = (x: number, y: number) => `matrix(0.866 -0.5 0 1 ${x} ${y})`;

/** A flat shape given thickness: `depth` is how far the back face sits from the front one. */
function Slab({
  d,
  at,
  depth,
  children,
}: {
  d: string;
  at: string;
  depth: [number, number];
  children?: ReactNode;
}) {
  const [dx, dy] = depth;
  const count = Math.max(Math.ceil(Math.hypot(dx, dy)), 1);
  const layers = Array.from({ length: count }, (_, i) => {
    const t = (count - i) / count;
    return `translate(${dx * t} ${dy * t}) ${at}`;
  });
  return (
    <g fillRule="evenodd">
      {/* Every layer is outlined first, then filled, so only the silhouette's edge survives. */}
      {[...layers, at].map((transform) => (
        <path key={transform} d={d} transform={transform} fill="none" {...LINE} strokeWidth={STROKE * 2} />
      ))}
      {layers.map((transform) => (
        <path key={transform} d={d} transform={transform} style={{ fill: SIDE }} />
      ))}
      <path d={d} transform={at} {...LINE} style={{ fill: FACE }} />
      {children ? <g transform={at}>{children}</g> : null}
    </g>
  );
}

function Lines({ d }: { d: string }) {
  return <path d={d} fill="none" {...LINE} />;
}

function Shaded({ d }: { d: string }) {
  return <path d={d} {...LINE} style={{ fill: SIDE }} />;
}

/** A thick rod, for handles and poles. */
function Rod({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" {...LINE} strokeWidth={7} />
      <path d={d} fill="none" style={{ stroke: SIDE, strokeWidth: 3, strokeLinecap: "round" }} />
    </>
  );
}

const ART = {
  book: (
    <Slab d={box(0, 0, 24, 36, 3)} at={leftWall(17, 12)} depth={[9, -5]}>
      <Lines d="M5 1V35" />
      <Shaded d="M12 0V14L15.5 11L19 14V0" />
    </Slab>
  ),
  articles: (
    <>
      <Slab d={box(0, 0, 22, 30, 3)} at={leftWall(24, 7)} depth={[3, -2]} />
      <Slab d={box(0, 0, 22, 30, 3)} at={leftWall(13, 16)} depth={[3, -2]}>
        <Lines d="M5 8H17M5 14H17M5 20H12" />
      </Slab>
    </>
  ),
  searchGaps: (
    <>
      <Slab d={box(0, 0, 26, 26, 4)} at={floor(32, 31)} depth={[0, 5]} />
      <Slab d={box(0, 0, 26, 26, 4)} at={floor(32, 24)} depth={[0, 5]}>
        <Lines d="M7 17H18" />
      </Slab>
      <Rod d="M10 9L24 17" />
      <Slab d={circle(0, 0, 11)} at={floor(35, 18)} depth={[0, 6]}>
        <path d={circle(0, 0, 7)} {...LINE} style={{ fill: FACE }} />
        <Lines d="M-4 1L1 -4" />
      </Slab>
    </>
  ),
  /** A lens over an empty card: a search that found nothing. */
  noMatch: (
    <>
      <Slab d={box(0, 0, 30, 30, 5)} at={floor(30, 30)} depth={[0, 6]}>
        <path d="M7 10H23M7 16H19M7 22H14" fill="none" {...LINE} strokeDasharray="0.1 4.5" />
      </Slab>
      <Rod d="M26 13L14 6" />
      <Slab d={circle(0, 0, 11)} at={floor(36, 20)} depth={[0, 6]}>
        <path d={circle(0, 0, 7)} {...LINE} style={{ fill: FACE }} />
      </Slab>
    </>
  ),
  search: (
    <>
      <Rod d="M39 39L51 51" />
      <Slab d={circle(17, 17, 17)} at={leftWall(13, 4)} depth={[6, -3]}>
        <path d={circle(17, 17, 11)} {...LINE} style={{ fill: FACE }} />
        <Lines d="M13 13L21 21M21 13L13 21" />
      </Slab>
    </>
  ),
  feedback: (
    <Slab
      d="M5 0H27Q32 0 32 5V21Q32 26 27 26H15L7 34V26H5Q0 26 0 21V5Q0 0 5 0Z"
      at={leftWall(16, 9)}
      depth={[8, -4]}
    >
      <Lines d="M11 8V10M21 8V10M10 16Q16 22 22 16" />
    </Slab>
  ),
  comments: (
    <>
      <Slab
        d={box(0, 0, 26, 18, 4)}
        at={leftWall(28, 8)}
        depth={[4, -2]}
      />
      <Slab
        d="M4 0H24Q28 0 28 4V16Q28 20 24 20H13L7 27V20H4Q0 20 0 16V4Q0 0 4 0Z"
        at={leftWall(9, 19)}
        depth={[5, -3]}
      >
        <Lines d="M6 7H22M6 13H16" />
      </Slab>
    </>
  ),
  brokenLink: (
    <>
      <Slab d={`${box(0, 0, 24, 15, 7.5)}${box(6, 5, 12, 5, 2.5)}`} at={floor(23, 25)} depth={[0, 5]} />
      <Slab d={`${box(0, 0, 24, 15, 7.5)}${box(6, 5, 12, 5, 2.5)}`} at={floor(42, 14)} depth={[0, 5]} />
      <Lines d="M22 15L17 10M30 13V7M42 46L47 51M34 49V55" />
    </>
  ),
  requests: (
    <>
      <Slab d={box(0, 0, 28, 28, 5)} at={floor(32, 27)} depth={[0, 9]}>
        <Shaded d={box(7, 7, 14, 14, 3)} />
      </Slab>
      <Slab d={box(0, 0, 16, 16, 3)} at={floor(32, 9)} depth={[0, 4]}>
        <Lines d="M4 6H12M4 11H9" />
      </Slab>
    </>
  ),
  announcements: (
    <>
      <Rod d="M25 40L29 52" />
      <Slab
        d="M3 12H10L30 2Q33 1 33 4V32Q33 35 30 34L10 24H3Q0 24 0 21V15Q0 12 3 12Z"
        at={rightWall(15, 24)}
        depth={[-6, -3]}
      >
        <Lines d="M10 12V24" />
      </Slab>
      <Lines d="M50 16L55 13M52 24H58M46 9L48 4" />
    </>
  ),
  roadmap: (
    <>
      <Slab d={box(0, 0, 26, 26, 4)} at={floor(32, 31)} depth={[0, 6]}>
        <Lines d="M6 18H14" />
      </Slab>
      <Rod d="M32 44V10" />
      <Slab d="M0 2Q6 -2 12 2T24 2V16Q18 20 12 16T0 16Z" at={leftWall(34, 7)} depth={[2, -1]} />
    </>
  ),
  members: (
    <Slab d={box(0, 0, 36, 26, 4)} at={leftWall(14, 11)} depth={[6, -3]}>
      <path d={circle(11, 9, 4)} {...LINE} style={{ fill: SIDE }} />
      <Shaded d="M5 20Q5 15 11 15T17 20Z" />
      <Lines d="M22 9H30M22 15H30M22 20H26" />
    </Slab>
  ),
  activity: (
    <Slab d={circle(18, 18, 18)} at={leftWall(14, 5)} depth={[7, -4]}>
      <Lines d="M18 8V18L26 22M18 3V4M33 18H32M18 33V32M3 18H4" />
    </Slab>
  ),
  assistant: (
    <>
      <Slab
        d="M5 0H27Q32 0 32 5V19Q32 24 27 24H15L7 32V24H5Q0 24 0 19V5Q0 0 5 0Z"
        at={leftWall(9, 16)}
        depth={[6, -3]}
      >
        <Lines d="M8 9H24M8 15H18" />
      </Slab>
      <Shaded d="M48 3Q49.5 11.5 58 13Q49.5 14.5 48 23Q46.5 14.5 38 13Q46.5 11.5 48 3Z" />
    </>
  ),
  posts: (
    <Slab d={box(0, 0, 28, 34, 4)} at={leftWall(18, 10)} depth={[7, -4]}>
      <Shaded d="M7 15L14 7L21 15Z" />
      <Lines d="M7 22H21M7 27H16" />
    </Slab>
  ),
  tags: (
    <Slab
      d="M2 0H20Q23 0 25 2L40 17Q43 20 40 23L23 40Q20 43 17 40L2 25Q0 23 0 20V2Q0 0 2 0Z"
      at={leftWall(14, 4)}
      depth={[6, -3]}
    >
      <path d={circle(10, 10, 4)} {...LINE} style={{ fill: SIDE }} />
      {/* The string is what makes it read as a tag. */}
      <Lines d="M10 10Q0 9 -5 -1" />
      <Lines d="M14 26L26 14M20 31L29 22" />
    </Slab>
  ),
  locked: (
    <g transform="translate(-1 -8)">
      {/* The shackle sits halfway into the body's depth */}
      <g transform={`translate(3.5 -2) ${leftWall(16, 25)}`}>
        <Rod d="M8 4V-7A8 8 0 0 1 24 -7V4" />
      </g>
      <Slab d={box(0, 0, 32, 24, 5)} at={leftWall(16, 25)} depth={[7, -4]}>
        <Shaded d="M14.4 11.6A3.8 3.8 0 1 1 17.6 11.6L18.8 17.5H13.2Z" />
      </Slab>
    </g>
  ),
  notFound: (
    <g transform="translate(0 -3)">
      <Slab d={box(0, 0, 18, 18, 4)} at={floor(32, 42)} depth={[0, 5]} />
      <Rod d="M32 50V9" />
      <Slab d="M0 0H18L25 6L18 12H0Z" at={rightWall(32, 16)} depth={[-3, -2]}>
        <Lines d="M5 6H14" />
      </Slab>
      <Slab d="M0 0H-18L-24 5L-18 10H0Z" at={leftWall(32, 29)} depth={[3, -2]} />
    </g>
  ),
} satisfies Record<string, ReactNode>;

export type IllustrationName = keyof typeof ART;

export const ILLUSTRATION_NAMES = Object.keys(ART) as IllustrationName[];

export function Illustration({
  name,
  size = 64,
  className,
}: {
  name: IllustrationName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("shrink-0 overflow-visible text-neutral-400 dark:text-neutral-500", className)}
    >
      {ART[name]}
    </svg>
  );
}
