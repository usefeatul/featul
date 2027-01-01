"use client";

import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion, notionChip, type NotionColor } from "@/components/requests/page/notion";

/** Notion pieces for what a Next step row holds once open: tags, buttons, icons and properties. */

export const chipClass = "inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-[4px] px-1.5 text-xs leading-4 tabular-nums";
export const chip = (color: NotionColor) => cn(chipClass, notionChip[color].chip);

export const blueButtonClass =
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] bg-[#2383E2] px-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-[#2383E2]";
export const outlineButtonClass = cn(
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] border border-[#37352F]/[0.16] px-2.5 text-[13px] font-medium transition-colors dark:border-white/[0.12]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40",
  notion.text,
  notion.hover,
);
export const textLinkClass = "cursor-pointer text-[13px] font-medium text-[#2383E2] hover:underline dark:text-[#529CCA]";

export const ICONS = {
  thumb: "M2 21h3V9H2v12Zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6c-.4.4-.6.9-.6 1.4v10a2 2 0 0 0 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2Z",
  search: "M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2Z",
  page: "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 1.5V9h5.5L13 3.5Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
  tag: "M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .55.22 1.05.59 1.42l9 9a2 2 0 0 0 2.82 0l7-7a2 2 0 0 0 0-2.82ZM6.5 8A1.5 1.5 0 1 1 6.5 5a1.5 1.5 0 0 1 0 3Z",
  refresh: "M17.6 6.4A8 8 0 1 0 19.7 14h-2.1a6 6 0 1 1-1.4-6.2L13 11h7V4l-2.4 2.4Z",
  text: "M5 4v3h5.5v12h3V7H19V4H5Z",
  link: "M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12ZM8 13h8v-2H8v2Zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10Z",
} as const;

export function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn("size-4 shrink-0", notion.icon, className)}>
      <path d={ICONS[name]} fill="currentColor" />
    </svg>
  );
}

/** A Notion property inside an open row: an icon and a name, then the value. */
export function DetailProperty({ icon, label, children }: { icon: keyof typeof ICONS; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[26px] items-center gap-2 text-[13px]">
      <span className={cn("flex w-[110px] shrink-0 items-center gap-1.5", notion.label)}>
        <Icon name={icon} className="size-3.5" />
        {label}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</span>
    </div>
  );
}

