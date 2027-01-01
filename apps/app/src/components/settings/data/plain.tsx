"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { FeatureRing, UsageRing } from "../billing/usage";

/**
 * A Data row in the settings window: the source's logo, its name, and its import
 * status on the right (a green tick with the count once it has been used, a
 * dotted ring before). Pointing at the row swaps the status for the action.
 */
export function PlainDataRow({
  icon,
  label,
  count,
  hint,
  action,
  locked,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  /** Requests that came from this source; undefined for a row with no status ring. */
  count?: number;
  /** What the source brings, shown before it has been used. */
  hint: string;
  action: string;
  /** Shown instead of the action when the plan doesn't include the source. */
  locked?: string;
  onClick: () => void;
}) {
  const used = typeof count === "number" && count > 0;
  const status = (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-[13px] tabular-nums", used ? notion.label : notion.faint)}>
      {typeof count === "number" ? (used ? <FeatureRing on /> : <UsageRing ratio={null} />) : null}
      {used ? `${count.toLocaleString()} ${count === 1 ? "request" : "requests"}` : hint}
    </span>
  );
  const body = (
    <>
      <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span>
      <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{label}</span>
    </>
  );

  if (locked) {
    return (
      <div className="-mx-2 flex h-9 items-center gap-2.5 px-2 text-sm">
        {body}
        <span className={cn("shrink-0 text-[13px]", notion.faint)}>{locked}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group -mx-2 flex h-9 w-[calc(100%+1rem)] cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-sm outline-none",
        "hover:bg-[#37352F]/[0.04] focus-visible:bg-[#37352F]/[0.04] dark:hover:bg-white/[0.04] dark:focus-visible:bg-white/[0.04]",
      )}
    >
      {body}
      <span className="contents group-hover:hidden group-focus-visible:hidden">{status}</span>
      <span className="hidden shrink-0 text-[13px] font-medium text-[#2383E2] group-hover:inline group-focus-visible:inline">
        {action} →
      </span>
    </button>
  );
}

/** A filled tile with an arrow out of it, for the export row. */
export function ExportTileIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4", notion.icon)}>
      <rect x="1.5" y="1.5" width="13" height="13" rx="3.5" fill="currentColor" />
      <path
        d="M8 9.6V4.2M5.6 6.6 8 4.2l2.4 2.4M4.8 11.6h6.4"
        fill="none"
        stroke="white"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dark:stroke-[#191919]"
      />
    </svg>
  );
}
