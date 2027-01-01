"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

/* The ghost empty state (Paper "Empty 3 · Ghost rows", "Ghost empty states · every page"):
   the list's own layout as six faded placeholder rows, and on top the tilted pages with
   the list's glyph, what's missing, one line and an inline action. */

export type GhostKind =
  | "key"
  | "member"
  | "invite"
  | "board"
  | "tag"
  | "update"
  | "issue"
  | "domain"
  | "idea"
  | "roadmap"
  | "article"
  | "search"
  | "bell"
  | "comment"
  | "plug"
  | "import"
  | "chart";

/** Six rows, fading gently so the last ones still show. */
export const GHOST_FADE = ["opacity-90", "opacity-75", "opacity-55", "opacity-40", "opacity-25", "opacity-[0.12]"];
/** A faded bar standing in for a line of text; give it a height and width. */
export const ghostBar = "rounded-full bg-[#37352F]/[0.07] dark:bg-white/[0.08]";
/** A darker bar, for titles. */
export const ghostTitle = "rounded-full bg-[#37352F]/[0.09] dark:bg-white/[0.1]";

const glyphFill = "fill-[#B4B3B0] dark:fill-[#737373]";
const glyphStroke = "stroke-[#B4B3B0] dark:stroke-[#737373]";
/** Holes cut into a glyph are painted in the front page's colour. */
const pageFill = "fill-[#E3E2E0] dark:fill-[#363636]";
const pageStroke = "stroke-[#E3E2E0] dark:stroke-[#363636]";

function Glyph({ kind }: { kind: GhostKind }) {
  switch (kind) {
    case "key":
      return (
        <g>
          <circle cx="54" cy="36" r="7.5" className={glyphFill} />
          <circle cx="52.5" cy="36" r="2.6" className={pageFill} />
          <rect x="59" y="34.4" width="14" height="3.2" rx="1.6" className={glyphFill} />
          <rect x="66" y="35" width="3.2" height="7" rx="1.2" className={glyphFill} />
          <rect x="70" y="35" width="3" height="5" rx="1.2" className={glyphFill} />
        </g>
      );
    case "member":
      return (
        <g className={glyphFill}>
          <circle cx="60" cy="29.5" r="6" />
          <path d="M48.5 49.5a11.5 9.5 0 0 1 23 0v.5a1.5 1.5 0 0 1-1.5 1.5H50a1.5 1.5 0 0 1-1.5-1.5z" />
        </g>
      );
    case "invite":
      return (
        <g>
          <rect x="46.5" y="27" width="27" height="19" rx="3.5" className={glyphFill} />
          <path
            d="M48.5 29.5l11.5 8.5 11.5-8.5"
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={pageStroke}
          />
        </g>
      );
    case "board":
      return (
        <g className={glyphFill}>
          <rect x="46.5" y="25.5" width="7.5" height="22" rx="2" />
          <rect x="56.25" y="25.5" width="7.5" height="15" rx="2" />
          <rect x="66" y="25.5" width="7.5" height="18.5" rx="2" />
        </g>
      );
    case "tag":
      return (
        <g>
          <path
            d="M47 27.5a2.5 2.5 0 0 1 2.5-2.5h10.2c.7 0 1.3.3 1.8.7l11 11a2.5 2.5 0 0 1 0 3.6l-9.4 9.4a2.5 2.5 0 0 1-3.6 0l-11-11a2.5 2.5 0 0 1-.7-1.8z"
            className={glyphFill}
          />
          <circle cx="53" cy="31" r="2.3" className={pageFill} />
        </g>
      );
    case "update":
      return (
        <g className={glyphFill}>
          <path d="M47.5 31.5h5.5l14.2-7.6c1.1-.6 2.3.2 2.3 1.4v24.4c0 1.2-1.2 2-2.3 1.4L53 43.5h-5.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" />
          <path d="M51.5 45.5h5l1.8 6.5a1.4 1.4 0 0 1-1.4 1.8h-2.4a1.6 1.6 0 0 1-1.5-1.2z" />
        </g>
      );
    case "domain":
      return (
        <g>
          <circle cx="60" cy="37" r="11.5" className={glyphFill} />
          <path
            d="M48.5 37h23M60 25.5c3.6 3.3 4.9 7.3 4.9 11.5S63.6 45.2 60 48.5M60 25.5c-3.6 3.3-4.9 7.3-4.9 11.5s1.3 8.2 4.9 11.5"
            fill="none"
            strokeWidth="1.8"
            className={pageStroke}
          />
        </g>
      );
    case "issue":
      return (
        <g>
          <circle cx="60" cy="37" r="10" fill="none" strokeWidth="3.4" className={glyphStroke} />
          <circle cx="60" cy="37" r="3.4" className={glyphFill} />
        </g>
      );
    case "idea":
      return (
        <g className={glyphFill}>
          <circle cx="60" cy="33" r="10" />
          <rect x="55" y="42" width="10" height="6" rx="2" />
          <rect x="56.5" y="50" width="7" height="3" rx="1.5" />
        </g>
      );
    case "roadmap":
      return (
        <g className={glyphFill}>
          <rect x="45" y="26" width="18" height="6" rx="3" />
          <rect x="53" y="35" width="22" height="6" rx="3" />
          <rect x="48" y="44" width="14" height="6" rx="3" />
        </g>
      );
    case "article":
      return (
        <g className={glyphFill}>
          <path d="M46 27.5a2 2 0 0 1 2-2h8.5a3.5 3.5 0 0 1 3.5 3.5v21a3 3 0 0 0-3-3H48a2 2 0 0 1-2-2z" />
          <path d="M74 27.5a2 2 0 0 0-2-2h-8.5A3.5 3.5 0 0 0 60 29v21a3 3 0 0 1 3-3h9a2 2 0 0 0 2-2z" />
        </g>
      );
    case "search":
      return (
        <g className={glyphStroke} fill="none" strokeLinecap="round">
          <circle cx="57" cy="35" r="8.5" strokeWidth="3.6" />
          <path d="M63.5 41.5l7 7" strokeWidth="4" />
        </g>
      );
    case "bell":
      return (
        <g className={glyphFill}>
          <path d="M60 24.5a9 9 0 0 1 9 9v6.5l2.6 4.2a1.2 1.2 0 0 1-1 1.8H49.4a1.2 1.2 0 0 1-1-1.8L51 40v-6.5a9 9 0 0 1 9-9z" />
          <path d="M56 48h8a4 4 0 0 1-8 0z" />
        </g>
      );
    case "plug":
      return (
        <g className={glyphFill}>
          <rect x="53.5" y="23" width="3.4" height="9" rx="1.7" />
          <rect x="63.1" y="23" width="3.4" height="9" rx="1.7" />
          <path d="M49.5 31h21a1 1 0 0 1 1 1v3.5a11.5 11.5 0 0 1-23 0V32a1 1 0 0 1 1-1z" />
          <rect x="58.3" y="44" width="3.4" height="9" rx="1.7" />
        </g>
      );
    case "import":
      return (
        <g className={glyphFill}>
          <rect x="58.3" y="23" width="3.4" height="15" rx="1.7" />
          <path d="M52.6 34.5h14.8a1 1 0 0 1 .7 1.7l-7.4 7.5a1 1 0 0 1-1.4 0l-7.4-7.5a1 1 0 0 1 .7-1.7z" />
          <path d="M47.5 44a1.75 1.75 0 0 1 1.75 1.75v3.5h21.5v-3.5a1.75 1.75 0 0 1 3.5 0v5a2 2 0 0 1-2 2h-25a2 2 0 0 1-2-2v-5A1.75 1.75 0 0 1 47.5 44z" />
        </g>
      );
    case "chart":
      return (
        <path
          d="M46.5 47.5l8-11 6 5 9.5-14"
          fill="none"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={glyphStroke}
        />
      );
    case "comment":
      return (
        <path
          d="M47 28a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-9l-6 5v-5h-3a4 4 0 0 1-4-4z"
          className={glyphFill}
        />
      );
  }
}

/**
 * Tilted pages with the list's glyph on the front one. With `badge`, a blue + is cut out of
 * its corner: used where the person looking can add the first one.
 */
/** The corner badge: a blue + for "add one", a green lock for "comes with a paid plan". */
export type GhostBadge = boolean | "lock";

export function GhostIcon({ kind, badge = true }: { kind: GhostKind; badge?: GhostBadge }) {
  const id = React.useId();
  const cut = `${id}-cut`;
  const pages = (
    <>
      <rect x="22" y="14" width="44" height="56" rx="7" transform="rotate(-9 44 42)" className="fill-[#F1F1EF] dark:fill-[#262626]" />
      <rect x="54" y="14" width="44" height="56" rx="7" transform="rotate(9 76 42)" className="fill-[#EBEBE9] dark:fill-[#2C2C2C]" />
      <rect x="37" y="8" width="46" height="60" rx="7" className={pageFill} />
      <Glyph kind={kind} />
    </>
  );
  return (
    <svg viewBox="0 0 120 80" aria-hidden className="h-16 w-24 shrink-0">
      {badge ? (
        <>
          <mask id={cut}>
            <rect width="120" height="80" fill="#fff" />
            <circle cx="84" cy="60" r="12.5" fill="#000" />
          </mask>
          <g mask={`url(#${cut})`}>{pages}</g>
          {badge === "lock" ? (
            <>
              <circle cx="84" cy="60" r="10" className="fill-[#4D7A1B] dark:fill-[#8DBA52]" />
              <path d="M81.6 59v-1.7a2.4 2.4 0 0 1 4.8 0V59" fill="none" strokeWidth="1.6" className="stroke-white dark:stroke-[#17230B]" />
              <rect x="79.8" y="58.6" width="8.4" height="6.4" rx="1.4" className="fill-white dark:fill-[#17230B]" />
            </>
          ) : (
            <>
              <circle cx="84" cy="60" r="10" className="fill-[#2383E2] dark:fill-[#4A9BEA]" />
              <path d="M84 55.5v9M79.5 60h9" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </>
      ) : (
        pages
      )}
    </svg>
  );
}

export type GhostAction = { label: string; onClick?: () => void; href?: string; external?: boolean };

const actionClass = "cursor-pointer font-medium text-[#2383E2] hover:underline dark:text-[#5B9FE8]";

function ActionLink({ action }: { action: GhostAction }) {
  if (action.href && action.external) {
    return (
      <a href={action.href} target="_blank" rel="noreferrer" className={actionClass}>
        {action.label}
      </a>
    );
  }
  if (action.href) {
    return (
      <Link href={action.href} className={actionClass}>
        {action.label}
      </Link>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={actionClass}>
      {action.label}
    </button>
  );
}

/**
 * The soft spot under the words: solid in the middle, then easing out over a long falloff,
 * so the faded rows, month lines and today line behind melt into it rather than stop at an edge.
 */
/** The ghost spot's colour on a flat card (see `flatCardClass`). */
export const cardGhostSurface = "[--ghost-surface:#F4F4F2] dark:[--ghost-surface:#2A2A2A]";

function blend(surface: string) {
  const mix = (amount: number) => `color-mix(in srgb, ${surface} ${amount}%, transparent)`;
  return `radial-gradient(closest-side, ${surface} 42%, ${mix(88)} 54%, ${mix(62)} 66%, ${mix(34)} 78%, ${mix(12)} 90%, transparent 100%)`;
}

/**
 * The icon, what's missing, one line and the action, on a soft spot of `surface` so the
 * faded rows behind don't run through the words. `surface` is the colour under the ghost
 * (a CSS colour or var); left out, it's the settings well.
 */
export function GhostMessage({
  kind,
  badge = true,
  title,
  line,
  action,
  surface,
  className,
  role,
  titleRole,
  children,
}: {
  kind: GhostKind;
  badge?: GhostBadge;
  title: React.ReactNode;
  line?: React.ReactNode;
  action?: GhostAction | null;
  surface?: string;
  className?: string;
  role?: string;
  titleRole?: string;
  /** Under the line, such as a button. */
  children?: React.ReactNode;
}) {
  return (
    <div
      role={role}
      className={cn(
        // Room around the words for the spot to fade out in.
        "flex flex-col items-center gap-1 px-16 py-10 text-center",
        !surface && "[--ghost-surface:#F9F9F8] dark:[--ghost-surface:#202020]",
        className,
      )}
      style={{ backgroundImage: blend(surface ?? "var(--ghost-surface)") }}
    >
      <GhostIcon kind={kind} badge={badge} />
      <p role={titleRole} className={cn("m-0 pt-2 text-sm font-semibold [overflow-wrap:anywhere]", notion.text)}>
        {title}
      </p>
      {line || action ? (
        <p className={cn("m-0 max-w-md text-[13px] leading-[18px] text-balance", notion.label)}>
          {line}
          {action ? (
            <>
              {line ? " " : null}
              <ActionLink action={action} />
            </>
          ) : null}
        </p>
      ) : null}
      {children}
    </div>
  );
}

/**
 * A ghost: `rows` (the faded layout, six rows of it) with the message centred on top.
 * Sized by its rows; `surface` is the colour it sits on.
 */
export function Ghost({
  rows,
  className,
  messageClassName,
  ...message
}: React.ComponentProps<typeof GhostMessage> & {
  rows: React.ReactNode;
  messageClassName?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div aria-hidden className="pointer-events-none select-none">
        {rows}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <GhostMessage {...message} className={cn("max-w-full", messageClassName)} />
      </div>
    </div>
  );
}
