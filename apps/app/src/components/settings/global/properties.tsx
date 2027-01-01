"use client";

import type React from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

/*
 * Settings laid out like a Notion page's properties (Paper "Settings · Workspace
 * and Help Center options", Help B and Workspace C): a grey label with its icon
 * on the left, the value beside it, and any action pinned to the right edge.
 * Drawn like the request page's properties.
 */

export const propertyTextClass = cn("text-sm leading-[18px]", notion.text);

/** A value you can click, lighting up on hover like a Notion property. */
export const propertyValueClass = cn(
  "-mx-1.5 inline-flex min-h-[30px] min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
  notion.hover,
  propertyTextClass,
);

/** A text field drawn as a property value: no box until you hover or type in it. */
export const propertyInputClass = cn(
  "-mx-1.5 h-[30px] min-w-0 flex-1 rounded-[4px] px-1.5 text-sm leading-[18px] transition-colors md:text-sm",
  notion.hover,
  notion.text,
  "focus-visible:bg-[#37352F]/[0.04] dark:focus-visible:bg-white/[0.04] placeholder:text-[#C7C6C4] dark:placeholder:text-[#5A5A5A]",
);

/** A quiet text action at the right edge of a property, such as Copy. */
export const propertyActionClass = cn(
  "shrink-0 cursor-pointer rounded-[4px] px-1.5 py-1 text-[13px] leading-4 font-medium transition-colors disabled:cursor-default disabled:opacity-50",
  notion.faint,
  "hover:text-[#37352F] dark:hover:text-[#D4D4D4]",
);

/** A quiet action that removes something, such as Disconnect: it turns red on hover. */
export const propertyDangerActionClass = cn(
  "shrink-0 cursor-pointer rounded-[4px] px-1.5 py-1 text-[13px] leading-4 font-medium transition-colors disabled:cursor-default disabled:opacity-50",
  notion.faint,
  "hover:bg-[#FDEBEC] hover:text-[#C4554D] focus-visible:bg-[#FDEBEC] focus-visible:text-[#C4554D] dark:hover:bg-[#332523] dark:hover:text-[#E16F64] dark:focus-visible:bg-[#332523] dark:focus-visible:text-[#E16F64]",
);

/**
 * For a row whose value is a set of picture cards (Theme, Sidebar, Methods):
 * the label lines up with the middle of the cards, and on phones the cards
 * always sit under the label.
 */
export const propertyTileRowClass = "[&>dt]:h-[62px] max-sm:[&>dd]:basis-full";

export function PropertyList({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <dl aria-label={label} className={cn("flex flex-col", className)}>
      {children}
    </dl>
  );
}

export function PropertyRow({
  icon: Icon,
  label,
  children,
  action,
  note,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: React.ReactNode;
  children: React.ReactNode;
  /** Pinned to the row's right edge, like Scan again or a switch. */
  action?: React.ReactNode;
  /** A faint line under the value, for help that doesn't fit in it. */
  note?: React.ReactNode;
  className?: string;
}) {
  return (
    // On phones a value that can't fit beside its label (tiles, swatches, long
    // lines) drops under it; everything else stays on one line.
    <div className={cn("flex items-start gap-3 max-sm:flex-wrap max-sm:gap-y-0", className)}>
      <dt className={cn("flex h-9 w-32 shrink-0 items-center gap-2 text-sm leading-[18px] max-sm:!h-9 sm:w-40", notion.label)}>
        <Icon className={cn("size-4 shrink-0", notion.icon)} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="flex min-w-0 flex-1 flex-col max-sm:basis-auto">
        <div className="flex min-h-9 min-w-0 items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center">{children}</div>
          {action ? <div className="flex shrink-0 items-center gap-1">{action}</div> : null}
        </div>
        {note ? <p className={cn("-mt-1 pb-1.5 text-xs leading-4 [contain:inline-size]", notion.faint)}>{note}</p> : null}
      </dd>
    </div>
  );
}

/**
 * The value of a public switch row: where people can read it when it's on,
 * and that only the team can see it when it's off.
 */
export function PropertyPublicLine({
  on,
  host,
  lead = "Anyone can read it at",
  off = "Only your team can see it",
}: {
  on: boolean;
  host: string;
  lead?: string;
  off?: string;
}) {
  if (!on) return <span className={cn("truncate text-sm leading-[18px]", notion.label)}>{off}</span>;
  return (
    <span className={cn("min-w-0 truncate", propertyTextClass)}>
      {lead}{" "}
      <a href={`https://${host}`} target="_blank" rel="noreferrer" className={cn("font-mono text-[12.5px]", notion.link)}>
        {host}
      </a>
    </span>
  );
}

/** A value that is plain grey text, such as what a switch does when it's on or off. */
export function PropertyMuted({ children }: { children: React.ReactNode }) {
  return <span className={cn("truncate text-sm leading-[18px]", notion.label)}>{children}</span>;
}

/** An empty value, in the placeholder grey. */
export function PropertyEmpty({ children = "Empty" }: { children?: React.ReactNode }) {
  return <span className={cn("text-sm leading-[18px]", notion.placeholder)}>{children}</span>;
}
