"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { flatCardClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { dayLabel } from "./trends";

/**
 * Pieces the article analytics panel and the search gap peek share (Paper "Combined A"):
 * day bars, moments in a timeline with an icon in a tinted tile, and the flat Next step card.
 */

export type Tone = "gray" | "blue" | "purple" | "green" | "red" | "yellow";

const TONES: Record<Tone, { tile: string; icon: string }> = {
  gray: { tile: "bg-[#91918E]/[0.14] dark:bg-[#9B9B9B]/[0.14]", icon: "text-[#91918E] dark:text-[#9B9B9B]" },
  blue: { tile: "bg-[#2383E2]/[0.12] dark:bg-[#5B97BD]/[0.14]", icon: "text-[#2383E2] dark:text-[#5B97BD]" },
  purple: { tile: "bg-[#9A6DD7]/[0.14] dark:bg-[#9A6DD7]/[0.15]", icon: "text-[#9A6DD7]" },
  green: { tile: "bg-[#448361]/[0.13] dark:bg-[#6C9B7D]/[0.16]", icon: "text-[#448361] dark:text-[#6C9B7D]" },
  red: { tile: "bg-[#D44C47]/[0.12] dark:bg-[#E16F64]/[0.14]", icon: "text-[#D44C47] dark:text-[#E16F64]" },
  yellow: { tile: "bg-[#CB912F]/[0.14] dark:bg-[#CA9849]/[0.16]", icon: "text-[#CB912F] dark:text-[#CA9849]" },
};

/** Filled glyphs, drawn in the tile's colour. */
const GLYPHS = {
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z",
  rise: "M3 17.5l6-6 4 4 6.2-7.1V12h2V5h-7v2h3.6L13 12.6l-4-4-7.4 7.5L3 17.5Z",
  fall: "M3 6.5l6 6 4-4 6.2 7.1V12h2v7h-7v-2h3.6L13 11.4l-4 4-7.4-7.5L3 6.5Z",
  alert: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 5v7h2V7h-2Zm0 9v2h2v-2h-2Z",
  eye: "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  sparkle: "M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7L12 2Zm7 13l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z",
  flag: "M5 2h2v20H5V2Zm3 2h11l-2.6 4.5L19 13H8V4Z",
  pencil: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z",
  globe:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8ZM12 4c.8 1.1 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.9 1.9-4ZM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4H4.3Zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16ZM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.3 6.7 8 8Zm4 12c-.8-1.1-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.9-1.9 4Zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4Zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6Zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4h-3.4Z",
  megaphone:
    "M18 11v2h4v-2h-4Zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61ZM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4ZM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4Zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34Z",
  doc: "M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6Zm2 16H8v-2h8v2Zm0-4H8v-2h8v2Zm-3-5V3.5L18.5 9H13Z",
  chat: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2Z",
  link: "M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12ZM8 13h8v-2H8v2Zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10Z",
  dismiss:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59Z",
  reopen: "M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8Z",
} as const;

export type Glyph = keyof typeof GLYPHS;

export function IconTile({ glyph, tone, size = "sm", className }: { glyph: Glyph; tone: Tone; size?: "sm" | "md"; className?: string }) {
  const md = size === "md";
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center",
        md ? "size-7 rounded-[8px]" : "size-[26px] rounded-[7px]",
        TONES[tone].tile,
        TONES[tone].icon,
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className={md ? "size-[15px]" : "size-3.5"}>
        <path d={GLYPHS[glyph]} fill="currentColor" />
      </svg>
    </span>
  );
}

/** "Mon, Dec 15" */
export const longDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** A moment in a timeline: its icon, what happened and a line of detail; `aside` sits at the end of the title. */
export function Moment({
  glyph,
  tone,
  title,
  aside,
  children,
  active = false,
  joinTop = false,
  joinBottom = false,
  onClick,
}: {
  glyph: Glyph;
  tone: Tone;
  title: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  active?: boolean;
  /** Its highlight runs on from the row above or into the row below, as one day. */
  joinTop?: boolean;
  joinBottom?: boolean;
  onClick?: () => void;
}) {
  const head = (
    <span className="flex items-baseline gap-3">
      <span className={cn("min-w-0 flex-1 text-sm leading-5 font-medium", notion.text)}>{title}</span>
      {aside ? <span className={cn("shrink-0 text-[13px] tabular-nums", notion.label)}>{aside}</span> : null}
    </span>
  );
  return (
    <li
      className={cn(
        "-mx-2 flex gap-3 rounded-[8px] px-2 py-2",
        active && "bg-[#2383E2]/[0.06] dark:bg-[#5B97BD]/[0.1]",
        joinTop && "rounded-t-none",
        joinBottom && "rounded-b-none",
      )}
    >
      <IconTile glyph={glyph} tone={tone} />
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-[3px]">
        {onClick ? (
          <button type="button" aria-pressed={active} onClick={onClick} className="cursor-pointer text-left">
            {head}
          </button>
        ) : (
          head
        )}
        {children}
      </div>
    </li>
  );
}

export function MomentDetail({ children }: { children: ReactNode }) {
  return <span className={cn("text-[13px] leading-[18px]", notion.label)}>{children}</span>;
}

const stepRowClass = cn(
  "flex w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-left transition-colors",
  "hover:bg-[#37352F]/[0.035] dark:hover:bg-white/[0.035] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
);

/** "Next step": a flat card a shade off the page with a faint edge and no shadow, one row per thing to do. */
export function NextStep({ children }: { children: ReactNode }) {
  return (
    <section className="mt-6 flex flex-col gap-2.5">
      <h3 className={cn("m-0 text-[15px] leading-5 font-semibold", notion.text)}>Next step</h3>
      <div
        className={cn(
          "flex flex-col overflow-hidden",
          flatCardClass,
          "[&>*+*]:border-t [&>*+*]:border-[#37352F]/[0.06] dark:[&>*+*]:border-white/[0.06]",
        )}
      >
        {children}
      </div>
    </section>
  );
}

type StepProps = { glyph: Glyph; tone: Tone; title: string; reason: ReactNode };

export function StepBody({ glyph, tone, title, reason, open }: StepProps & { open?: boolean }) {
  return (
    <>
      <IconTile glyph={glyph} tone={tone} size="md" />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className={cn("text-sm leading-[18px] font-medium", notion.text)}>{title}</span>
        <span className={cn("truncate text-[13px] leading-[18px]", notion.label)}>{reason}</span>
      </span>
      <span
        aria-hidden
        className={cn("text-base leading-[18px] transition-transform duration-150", notion.faint, open && "rotate-90")}
      >
        ›
      </span>
    </>
  );
}

/**
 * A row of the Next step card that opens in place, like a Notion toggle: what it holds sits
 * under the title, lined up with it, and the other rows stay where they are.
 */
export function StepToggle({
  open,
  onOpenChange,
  children,
  ...body
}: StepProps & { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className={cn(open && "bg-[#37352F]/[0.02] dark:bg-white/[0.025]")}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => onOpenChange(!open)} className={stepRowClass}>
        <StepBody {...body} open={open} />
      </button>
      {open ? (
        <div id={id} className="flex flex-col gap-3.5 pr-3.5 pb-3.5 pl-[54px]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** A row of the Next step card: a link when given `href` (in a new tab when `external`), else a button. */
export function StepRow({
  href,
  external = false,
  onClick,
  ...body
}: StepProps & { href?: string; external?: boolean; onClick?: () => void }) {
  if (href && external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={stepRowClass}>
        <StepBody {...body} />
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={stepRowClass}>
        <StepBody {...body} />
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={stepRowClass}>
      <StepBody {...body} />
    </button>
  );
}

/** For a row that opens a menu: the menu's trigger takes this button. */
export const stepButtonClass = stepRowClass;

export type BarPart = { value: number; className: string };
export type DayBar = { day: string; parts: BarPart[] };

/**
 * One bar a day, parts stacked from the bottom; a day with nothing gets a stub. The day under the
 * pointer, or `active` when there is none, is drawn full and tinted behind.
 */
export function DayBars({
  bars,
  active,
  onHover,
  label,
  head,
  legend,
  below,
  className,
}: {
  bars: DayBar[];
  active: number | null;
  onHover: (index: number | null) => void;
  label: string;
  /** Above the bars, on the left: what the active day holds. */
  head: ReactNode;
  legend: { label: string; className: string }[];
  /** Under the bars, above the dates, such as the marks of what happened. */
  below?: ReactNode;
  className?: string;
}) {
  const totals = bars.map((bar) => bar.parts.reduce((sum, part) => sum + part.value, 0));
  const most = Math.max(1, ...totals);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex h-4 items-center gap-3">
        <span className={cn("min-w-0 flex-1 truncate text-xs tabular-nums", notion.label)}>{head}</span>
        {legend.map((item) => (
          <span key={item.label} className={cn("flex items-center gap-[5px] text-xs", notion.label)}>
            <span aria-hidden className={cn("size-2 rounded-[2px]", item.className)} />
            {item.label}
          </span>
        ))}
      </div>
      <div
        role="img"
        aria-label={label}
        onPointerLeave={() => onHover(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const at = Math.floor(((event.clientX - box.left) / box.width) * bars.length);
          onHover(Math.max(0, Math.min(bars.length - 1, at)));
        }}
        className={cn(
          "flex h-[150px] items-end border-b border-[#37352F]/[0.09] dark:border-white/[0.08]",
          bars.length > 45 ? "gap-px" : bars.length > 14 ? "gap-[3px]" : "gap-1.5",
        )}
      >
        {bars.map((bar, index) => {
          const on = index === active;
          const total = totals[index]!;
          const parts = bar.parts.filter((part) => part.value > 0);
          return (
            <span
              key={bar.day}
              className={cn("flex h-full min-w-0 flex-1 flex-col-reverse rounded-t-[3px]", on && "bg-[#37352F]/[0.04] dark:bg-white/[0.04]")}
            >
              {total === 0 ? (
                <span className="h-0.5 shrink-0 rounded-t-[2px] bg-[#37352F]/[0.09] dark:bg-white/[0.08]" />
              ) : (
                parts.map((part, at) => (
                  <span
                    key={at}
                    className={cn("shrink-0", part.className, !on && "opacity-80", at === parts.length - 1 && "rounded-t-[3px]")}
                    style={{ height: `${(part.value / most) * 100}%` }}
                  />
                ))
              )}
            </span>
          );
        })}
      </div>
      {below}
      <div className={cn("flex justify-between text-xs tabular-nums", notion.faint)}>
        <span>{bars[0] ? dayLabel(bars[0].day) : ""}</span>
        <span>{bars.length > 2 ? dayLabel(bars[Math.floor((bars.length - 1) / 2)]!.day) : ""}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
