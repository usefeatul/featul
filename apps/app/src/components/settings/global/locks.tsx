"use client";

import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { LockIcon, Plus } from "@/components/global/icons";
import { CountLockTag, LockNote, LockedProperty, starterClass } from "@/components/help/notion/trends";
import { notion } from "@/components/requests/page/notion";
import { getPlanLimits, normalizePlan, type PlanKey } from "@/lib/plan";

/* The settings window's plan locks, the same as the app's: a count against the plan's cap
   with a lock that opens the plans, and a "Starter" lock on what only paid plans have. */

type CountKey = "maxNonSystemBoards" | "maxTags" | "maxChangelogTags" | "maxMembers";

const PLAN_LABELS: Record<PlanKey, string> = { free: "Free", starter: "Starter", professional: "Professional" };

/** The next plan up, and how many it holds; `null` at the top or when it holds no more. */
export function roomUp(plan: string | undefined, key: CountKey): { plan: PlanKey; room: number | null } | null {
  const current = normalizePlan(plan || "free");
  const next: PlanKey | null = current === "free" ? "starter" : current === "starter" ? "professional" : null;
  if (!next) return null;
  const here = getPlanLimits(current)[key];
  const there = getPlanLimits(next)[key];
  if (there !== null && here !== null && there <= here) return null;
  return { plan: next, room: there };
}

/** Whether a counted list is full and a bigger plan has room, so adding should open the plans. */
export function countLocked(plan: string | undefined, key: CountKey, count: number) {
  const limit = getPlanLimits(normalizePlan(plan || "free"))[key];
  return typeof limit === "number" && count >= limit && roomUp(plan, key) !== null;
}

function CountCard({
  count,
  limit,
  noun,
  note,
  plan,
  countKey,
}: {
  count: number;
  limit: number;
  noun: string;
  note: ReactNode;
  plan: string | undefined;
  countKey: CountKey;
}) {
  const left = limit - count;
  const up = roomUp(plan, countKey);
  return (
    <>
      <span className="flex items-baseline gap-1.5">
        <span className={cn("text-[13px] leading-[18px] font-medium tabular-nums", notion.text)}>
          {count} of {limit} {noun}
        </span>
        <span className={cn("ml-auto text-xs leading-4 tabular-nums", notion.faint)}>
          {left > 0 ? `${left} left` : left === 0 ? "Full" : `${-left} over`}
        </span>
      </span>
      <span aria-hidden className="flex gap-[3px]">
        {Array.from({ length: limit }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-[999px]",
              index < count ? "bg-[#4D7A1B]/60 dark:bg-[#8DBA52]/70" : "bg-[#37352F]/[0.08] dark:bg-white/[0.08]",
            )}
          />
        ))}
      </span>
      <span className={cn("text-xs leading-4", notion.label)}>{note}</span>
      {up ? (
        <LockNote>
          {PLAN_LABELS[up.plan]} {up.room === null ? "has no limit" : `has room for ${up.room}`}
        </LockNote>
      ) : null}
    </>
  );
}

type CountLockProps = {
  slug: string;
  plan: string | undefined;
  countKey: CountKey;
  count: number;
  /** What is counted, plural, as in "5 of 5 boards". */
  noun: string;
  /** How to make room without upgrading. */
  note: ReactNode;
  /** In place of the count card, such as the seats with faces. */
  card?: ReactNode;
};

function countLabel({ plan, countKey, count, noun }: CountLockProps, limit: number) {
  const up = roomUp(plan, countKey);
  return `${count} of ${limit} ${noun} used.${up ? ` ${PLAN_LABELS[up.plan]} ${up.room === null ? "has no limit" : `has room for ${up.room}`}.` : ""}`;
}

/** A section's New button once the plan's count is used: grey, with the count's lock, opening the plans. */
export function LockedNewButton(props: CountLockProps & { children: ReactNode }) {
  const { slug, plan, countKey, count, noun, note, card, children } = props;
  const limit = getPlanLimits(normalizePlan(plan || "free"))[countKey] ?? 0;
  return (
    <LockedProperty
      workspaceSlug={slug}
      plan={normalizePlan(plan || "free")}
      label={countLabel(props, limit)}
      align="end"
      bare
      wrapperClassName="inline-flex shrink-0"
      triggerClassName={cn(
        "inline-flex h-7 shrink-0 cursor-pointer items-center gap-2 rounded-[7px] pr-1 pl-2.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring",
        "bg-[#37352F]/[0.06] hover:bg-[#37352F]/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.11]",
        notion.text,
      )}
      card={card ?? <CountCard count={count} limit={limit} noun={noun} note={note} plan={plan} countKey={countKey} />}
    >
      {children}
      <CountLockTag count={count} limit={limit} />
    </LockedProperty>
  );
}

/** A settings table's last row once the plan's count is used: "+ New …", faded, with the lock. */
export function LockedAddRow(props: CountLockProps & { children: ReactNode }) {
  const { slug, plan, countKey, count, noun, note, card, children } = props;
  const limit = getPlanLimits(normalizePlan(plan || "free"))[countKey] ?? 0;
  return (
    <div role="row" className="flex">
      <LockedProperty
        workspaceSlug={slug}
        plan={normalizePlan(plan || "free")}
        label={countLabel(props, limit)}
        side="top"
        bare
        wrapperClassName="flex min-w-0 flex-1"
        triggerClassName={cn(
          "flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 px-3.5 text-left text-[13px] leading-[18px] transition-colors",
          "hover:bg-white dark:hover:bg-[#262626]",
          notion.faint,
        )}
        card={card ?? <CountCard count={count} limit={limit} noun={noun} note={note} plan={plan} countKey={countKey} />}
      >
        <Plus aria-hidden className="size-3.5" />
        {children}
        <CountLockTag count={count} limit={limit} className="ml-1" />
      </LockedProperty>
    </div>
  );
}

/** A small green "Starter" lock beside a paid-only setting; hover says what it does, click opens the plans. */
export function StarterLockTag({
  slug,
  title,
  note,
  preview,
}: {
  slug: string;
  /** What the setting gives, as in "Your own logo". */
  title: string;
  /** Where it shows. */
  note: ReactNode;
  /** A small picture of it, if any. */
  preview?: ReactNode;
}) {
  return (
    <LockedProperty
      workspaceSlug={slug}
      label={`${title} comes with Starter.`}
      align="end"
      bare
      wrapperClassName="inline-flex shrink-0"
      triggerClassName={cn(
        "inline-flex h-5 shrink-0 cursor-pointer items-center gap-1 rounded-[5px] pr-[7px] pl-[5px] text-xs font-semibold transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring",
        "bg-[#4D7A1B]/10 dark:bg-[#8DBA52]/[0.14]",
        starterClass,
      )}
      card={
        <>
          <span className="flex items-baseline gap-1.5">
            <span className={cn("text-[13px] leading-[18px] font-medium", notion.text)}>{title}</span>
            <span className={cn("ml-auto text-xs leading-4 font-semibold", starterClass)}>Starter</span>
          </span>
          {preview}
          <span className={cn("text-xs leading-4", notion.label)}>{note}</span>
        </>
      }
    >
      <LockIcon size={11} />
      Starter
    </LockedProperty>
  );
}
