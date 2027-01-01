"use client";

import React from "react";
import { flatCardClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import Pricing from "@/components/sidebar/pricing";
import { normalizePlan } from "@/lib/plan";
import { GHOST_FADE, GhostMessage, cardGhostSurface, ghostBar, type GhostAction, type GhostBadge, type GhostKind } from "@/components/global/GhostEmpty";

/* An empty settings list (Paper "Empty 3 · Ghost rows"): the table keeps its
   column names, faded rows run down the well to show what will fill it, and the
   tilted pages of the side peek's states sit on top with the list's glyph and a
   blue + badge. */

export type SettingsEmptyKind = Extract<
  GhostKind,
  "key" | "member" | "invite" | "board" | "tag" | "update" | "issue" | "domain" | "plug" | "import"
>;

/** The icon, what's missing, one line and the action, centred over the faded placeholder. */
function EmptyOverlay({
  kind,
  title,
  line,
  action,
  badge,
  children,
  className,
}: {
  kind: SettingsEmptyKind;
  title: string;
  line: React.ReactNode;
  action?: GhostAction;
  badge?: GhostBadge;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <GhostMessage
      role="row"
      titleRole="cell"
      kind={kind}
      title={title}
      line={line}
      action={action}
      badge={badge}
      // As wide as its words, so the spot fades out around them; the extra room above is the
      // message's own padding, which keeps the words where they were.
      className={cn("absolute left-1/2 -top-1.5 w-max max-w-full -translate-x-1/2", cardGhostSurface, className)}
    >
      {children}
    </GhostMessage>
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
const bar = cn("h-2", ghostBar);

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
  action?: GhostAction;
  label?: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className={cn("mt-1.5 overflow-hidden", flatCardClass)}
    >
      <div
        role="row"
        className={cn(
          "flex h-9 items-center gap-3 border-b border-[#E6E6E3] px-3.5 text-xs leading-4 dark:border-white/[0.07]",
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
const SENTENCE_GHOSTS = GHOST_FADE;

export function PlainEmptySentences({
  kind,
  title,
  line,
  action,
  label,
  badge,
  children,
}: {
  kind: SettingsEmptyKind;
  title: string;
  line: React.ReactNode;
  action?: GhostAction;
  label?: string;
  /** "lock" when it comes with a paid plan. */
  badge?: GhostBadge;
  /** Under the line, such as a See plans button. */
  children?: React.ReactNode;
}) {
  const chip = "h-3.5 rounded-full bg-[#37352F]/[0.1] dark:bg-white/[0.12]";
  return (
    <div
      role="table"
      aria-label={label}
      className={cn("relative mt-1.5 h-[236px] overflow-hidden", flatCardClass)}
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
      <EmptyOverlay kind={kind} title={title} line={line} action={action} badge={badge} className={children ? "-top-3" : "top-2.5"}>
        {children}
      </EmptyOverlay>
    </div>
  );
}

/**
 * Something that comes with a paid plan (Paper "Domain ghost 1", and the B lock ghosts
 * on "Settings · Integrations, Developers, Data locks"): the sentence well with a green
 * lock where the blue + sits, what it is, one line, and See plans opening the plans.
 */
export function PlanLockGhost({
  slug,
  plan,
  kind,
  label,
  title,
  line,
}: {
  slug: string;
  plan?: string | null;
  kind: SettingsEmptyKind;
  label?: string;
  title: string;
  line: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <PlainEmptySentences kind={kind} badge="lock" label={label} title={title} line={line}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-2.5 inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-[#4D7A1B] px-3 text-[13px] font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#8DBA52] dark:text-[#17230B]"
        >
          See plans
        </button>
      </PlainEmptySentences>
      <Pricing slug={slug} collapsed={false} plan={normalizePlan(plan || "free")} open={open} onOpenChange={setOpen} />
    </>
  );
}
