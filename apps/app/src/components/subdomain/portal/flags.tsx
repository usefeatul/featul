"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@featul/ui/components/tooltip";
import { getActiveRequestFlags, type RequestFlagVisual } from "@/components/global/flag-visuals";
import { FLAG_COLOR, FLAG_KIND, notionChip } from "@/components/requests/page/notion";
import type { RequestFlagKey, RequestFlags } from "@/types/request";

/** What each flag means to someone visiting the portal. */
const VISITOR_MEANING: Record<RequestFlagKey, string> = {
  isPinned: "Kept at the top by the team",
  isFeatured: "Highlighted by the team",
  isLocked: "No new comments",
};

/**
 * With `fit`, two or three flags show their words only when the title has room
 * (the row's `@container/title`); the icon stays and its tooltip names the flag.
 */
const LABEL_FIT: Record<number, string> = {
  1: "",
  2: "hidden @[26rem]/title:inline",
  3: "hidden @[34rem]/title:inline",
};

function FlagChip({
  flag,
  labelClass,
  size,
  tip,
  href,
  onClick,
}: {
  flag: RequestFlagVisual;
  labelClass?: string;
  size: "row" | "page";
  tip: boolean;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const [named, setNamed] = React.useState(true);
  const { key, label, Icon } = flag;

  const chip = (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px]",
        size === "row" ? "h-5 px-1.5 text-xs leading-none" : "h-[22px] gap-1.5 px-[7px] text-sm leading-[18px]",
        notionChip[FLAG_COLOR[FLAG_KIND[key]]].chip,
      )}
    >
      <Icon aria-hidden className="size-3 shrink-0" />
      <span ref={labelRef} className={labelClass}>
        {label}
      </span>
    </span>
  );
  if (!tip) return chip;

  return (
    <Tooltip onOpenChange={(open) => open && setNamed(Boolean(labelRef.current?.offsetWidth))}>
      <TooltipTrigger asChild>
        {href ? (
          <Link href={href} onClick={onClick} tabIndex={-1} aria-label={label} className="relative z-10 inline-flex shrink-0">
            {chip}
          </Link>
        ) : (
          <span className="relative z-10 inline-flex shrink-0">{chip}</span>
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom" className="px-2 py-1.5 text-xs font-medium">
        {named ? VISITOR_MEANING[key] : `${label}: ${VISITOR_MEANING[key].toLowerCase()}`}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The flags a visitor sees (Paper "Portal · Flags · options", option 5): the same Pinned, Featured
 * and Locked chips as the dashboard, each with its icon and a tooltip that says what it means.
 * `row` chips sit after an idea's title and link to it; `page` chips sit in the idea's Flags row.
 */
export function PortalFlagChips({
  flags,
  size = "row",
  tip = true,
  fit = false,
  icons = false,
  href,
  onClick,
  className,
}: {
  flags: RequestFlags;
  size?: "row" | "page";
  tip?: boolean;
  /** Hide the words in a narrow `@container/title`. */
  fit?: boolean;
  /** Icons only, for a column too narrow for words; the tooltip names the flag. */
  icons?: boolean;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}) {
  const active = getActiveRequestFlags(flags);
  if (active.length === 0) return null;

  return (
    <span className={cn("flex shrink-0 items-center", size === "row" ? "gap-1" : "flex-wrap gap-1.5", className)}>
      {active.map((flag) => (
        <FlagChip
          key={flag.key}
          flag={flag}
          size={size}
          tip={tip}
          labelClass={icons ? "hidden" : fit ? LABEL_FIT[active.length] : undefined}
          href={href}
          onClick={onClick}
        />
      ))}
    </span>
  );
}
