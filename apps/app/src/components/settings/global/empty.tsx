"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

/* An empty settings list (Paper "Empty 3 · Ghost rows"): the table keeps its
   column names, faded rows run down the well to show what will fill it, and the
   tilted pages of the side peek's states sit on top with the list's glyph and a
   blue + badge. */

export type SettingsEmptyKind = "key" | "member" | "invite" | "board" | "tag" | "update" | "issue" | "domain";

const glyphFill = "fill-[#B4B3B0] dark:fill-[#737373]";
const glyphStroke = "stroke-[#B4B3B0] dark:stroke-[#737373]";
/** Holes cut into a glyph are painted in the front page's colour. */
const pageFill = "fill-[#E3E2E0] dark:fill-[#363636]";
const pageStroke = "stroke-[#E3E2E0] dark:stroke-[#363636]";

function Glyph({ kind }: { kind: SettingsEmptyKind }) {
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
        <g>
          <path
            d="M47.5 31.5h5.5l14.2-7.6c1.1-.6 2.3.2 2.3 1.4v24.4c0 1.2-1.2 2-2.3 1.4L53 43.5h-5.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"
            className={glyphFill}
          />
          <path d="M51.5 45.5h5l1.8 6.5a1.4 1.4 0 0 1-1.4 1.8h-2.4a1.6 1.6 0 0 1-1.5-1.2z" className={glyphFill} />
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
  }
}

/** Tilted pages with the list's glyph on the front one and a blue + badge cut out of its corner. */
export function SettingsEmptyIcon({ kind }: { kind: SettingsEmptyKind }) {
  const id = React.useId();
  const cut = `${id}-cut`;
  return (
    <svg viewBox="0 0 120 80" aria-hidden className="h-16 w-24 shrink-0">
      <mask id={cut}>
        <rect width="120" height="80" fill="#fff" />
        <circle cx="84" cy="60" r="12.5" fill="#000" />
      </mask>
      <g mask={`url(#${cut})`}>
        <rect x="22" y="14" width="44" height="56" rx="7" transform="rotate(-9 44 42)" className="fill-[#F1F1EF] dark:fill-[#262626]" />
        <rect x="54" y="14" width="44" height="56" rx="7" transform="rotate(9 76 42)" className="fill-[#EBEBE9] dark:fill-[#2C2C2C]" />
        <rect x="37" y="8" width="46" height="60" rx="7" className={pageFill} />
        <Glyph kind={kind} />
      </g>
      <circle cx="84" cy="60" r="10" className="fill-[#2383E2] dark:fill-[#4A9BEA]" />
      <path d="M84 55.5v9M79.5 60h9" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

type EmptyAction = { label: string; onClick?: () => void; href?: string; external?: boolean };

/** The icon, what's missing, one line and the action, centred over the faded placeholder. */
function EmptyOverlay({
  kind,
  title,
  line,
  action,
  className,
}: {
  kind: SettingsEmptyKind;
  title: string;
  line: React.ReactNode;
  action?: EmptyAction;
  className?: string;
}) {
  const actionClass = "cursor-pointer font-medium text-[#2383E2] hover:underline dark:text-[#5B9FE8]";
  return (
    <div
      role="row"
      className={cn(
        "absolute inset-x-0 top-5 flex flex-col items-center gap-1 px-6 py-3.5 text-center",
        className,
        "bg-[radial-gradient(ellipse_46%_56%_at_50%_50%,#F9F9F8_62%,#F9F9F800_100%)]",
        "dark:bg-[radial-gradient(ellipse_46%_56%_at_50%_50%,#202020_62%,#20202000_100%)]",
      )}
    >
      <SettingsEmptyIcon kind={kind} />
      <p role="cell" className={cn("pt-2 text-sm font-semibold", notion.text)}>
        {title}
      </p>
      <p className={cn("max-w-md text-[13px] leading-[18px] text-balance", notion.label)}>
        {line}
        {action ? (
          <>
            {" "}
            {action.href ? (
              action.external ? (
                <a href={action.href} target="_blank" rel="noreferrer" className={actionClass}>
                  {action.label}
                </a>
              ) : (
                <Link href={action.href} className={actionClass}>
                  {action.label}
                </Link>
              )
            ) : (
              <button type="button" onClick={action.onClick} className={actionClass}>
                {action.label}
              </button>
            )}
          </>
        ) : null}
      </p>
    </div>
  );
}

const GHOSTS = [
  { opacity: "opacity-90", width: "w-[38%]" },
  { opacity: "opacity-75", width: "w-[26%]" },
  { opacity: "opacity-55", width: "w-[32%]" },
  { opacity: "opacity-40", width: "w-[22%]" },
  { opacity: "opacity-25", width: "w-[30%]" },
  { opacity: "opacity-[0.12]", width: "w-[24%]" },
];
const bar = "h-2 rounded-full bg-[#37352F]/[0.07] dark:bg-white/[0.08]";

/**
 * An empty list in the window: the PlainTable's well and header, faded rows,
 * and the icon with what's missing, one line on it, and an optional action.
 */
export function PlainEmptyTable({
  kind,
  head,
  title,
  line,
  action,
  label,
}: {
  kind: SettingsEmptyKind;
  /** The header row's cells, as the filled table has them. */
  head: React.ReactNode;
  title: string;
  line: React.ReactNode;
  action?: EmptyAction;
  label?: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className="mt-1.5 overflow-hidden rounded-xl bg-[#F9F9F8] dark:bg-[#202020]"
    >
      <div
        role="row"
        className={cn(
          "flex h-9 items-center gap-3 border-b border-[#EDEDEB] px-3.5 text-xs leading-4 dark:border-white/[0.07]",
          notion.label,
        )}
      >
        {head}
      </div>
      <div className="relative h-[216px]">
        <div aria-hidden className="flex flex-col">
          {GHOSTS.map((ghost, index) => (
            <div key={index} className={cn("flex h-9 items-center gap-3 px-3.5", ghost.opacity)}>
              <span className="flex-1">
                <span className={cn("block", bar, ghost.width)} />
              </span>
              <span className={cn("w-16 shrink-0", bar)} />
              <span className={cn("w-12 shrink-0", bar)} />
            </div>
          ))}
        </div>
        <EmptyOverlay kind={kind} title={title} line={line} action={action} />
      </div>
    </div>
  );
}

/**
 * An empty thing that is written as sentences rather than a table (Paper "Domain
 * 5 · Empty"): a grey well of faded sentence lines, each a dot, words and a
 * darker chip, under the same icon, line and action.
 */
const SENTENCE_GHOSTS = ["opacity-90", "opacity-75", "opacity-55", "opacity-40", "opacity-25", "opacity-[0.12]"];

export function PlainEmptySentences({
  kind,
  title,
  line,
  action,
  label,
}: {
  kind: SettingsEmptyKind;
  title: string;
  line: React.ReactNode;
  action?: EmptyAction;
  label?: string;
}) {
  const chip = "h-3.5 rounded-full bg-[#37352F]/[0.1] dark:bg-white/[0.12]";
  return (
    <div
      role="table"
      aria-label={label}
      className="relative mt-1.5 h-[236px] overflow-hidden rounded-xl bg-[#F9F9F8] dark:bg-[#202020]"
    >
      <div aria-hidden className="flex flex-col gap-5 px-5 py-5">
        {SENTENCE_GHOSTS.map((opacity, index) => (
          <div key={index} className={cn("flex items-center gap-2.5", opacity)}>
            <span className="size-4 shrink-0 rounded-full bg-[#37352F]/[0.08] dark:bg-white/[0.08]" />
            <span className={cn(bar, "w-[16%]")} />
            <span className={cn(chip, "w-[14%]")} />
            <span className={cn(bar, "w-[12%]")} />
            <span className={cn(chip, index % 2 ? "w-[18%]" : "w-[22%]")} />
          </div>
        ))}
      </div>
      <EmptyOverlay kind={kind} title={title} line={line} action={action} className="top-9" />
    </div>
  );
}
