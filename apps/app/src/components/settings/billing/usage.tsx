"use client";

import { getPlanLimits, type PlanLimits } from "@featul/api/shared/plan";
import type { PlanKey } from "@/lib/plan";
import type { BillingUsage } from "@/types/billing";
import { cn } from "@featul/ui/lib/utils";
import SectionCard from "../global/SectionCard";
import { notion } from "@/components/requests/page/notion";
import { PlainTable, plainCellClass, plainTableRowClass } from "../global/plain";
import { Button } from "@featul/ui/components/button";
import { type BillingCycle, getPlan, PLAN_ORDER } from "./data";

/*
 * Usage rings (Paper "Settings · Usage and Data options", Usage 4): how full a
 * limit is, with a dotted ring meaning there is no limit. Amber from 80% full.
 */
const RING_R = 6.5;
const RING_C = 2 * Math.PI * RING_R;

function usageRatio(used: number, limit: number | null) {
  return limit === null ? null : Math.min(1, used / Math.max(1, limit));
}

export function UsageRing({ ratio, near }: { ratio: number | null; near?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
      <circle
        cx="8"
        cy="8"
        r={RING_R}
        fill="none"
        strokeWidth="2.2"
        strokeDasharray={ratio === null ? "1.6 2.5" : undefined}
        className="stroke-[#37352F]/[0.14] dark:stroke-white/[0.13]"
      />
      {ratio !== null && ratio > 0 ? (
        <circle
          cx="8"
          cy="8"
          r={RING_R}
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={`${RING_C * Math.max(ratio, 0.06)} ${RING_C}`}
          transform="rotate(-90 8 8)"
          stroke={near ? "#D9730D" : "#2383E2"}
        />
      ) : null}
    </svg>
  );
}

/** A plan feature with no count: a green tick when it's included, a dotted ring when it isn't. */
export function FeatureRing({ on }: { on: boolean }) {
  if (!on) return <UsageRing ratio={null} />;
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
      <circle cx="8" cy="8" r="7.6" fill="#448361" />
      <path d="M4.9 8.2l2.1 2.1 4.2-4.5" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A limit with a count, or a plan feature that is either included or not. */
export type UsageTableRow =
  | {
      label: string;
      used: number;
      limit: number | null;
      /** The next plan's limit, or words such as "5 a month". */
      next?: number | null | string;
    }
  | {
      label: string;
      feature: true;
      on: boolean;
      /** Replaces "Included" in your column, e.g. "3 connected". */
      value?: string;
      /** Whether the next plan includes it, or words such as "500 a month". */
      next?: boolean | string;
    };

/** What the next plan adds beyond bigger limits, in the table's last row. */
const NEXT_PLAN_ADDS: Partial<Record<PlanKey, string>> = {
  starter: "Starter also adds branding, your own domain and integrations",
  professional: "Professional also adds Ask AI and help search insights",
};

const nearText = "text-[#D9730D] dark:text-[#E59A5B]";

/*
 * Billing's usage (Paper "Settings · Billing options", Billing 4): a table of what
 * you use on your plan beside what the next plan would give you, fullest first.
 * Nearly full limits are amber and their next-plan value is bright. On the top
 * plan the last column and the upgrade row go away. Help Center shows its own
 * limits in the same table.
 */
export function UsageTable({
  plan,
  rows,
  billingCycle = "monthly",
  onUpgrade,
}: {
  plan: PlanKey;
  /** Builds the rows from this plan's limits and the next plan's (null on the top plan). */
  rows: (limits: PlanLimits, next: PlanLimits | null) => UsageTableRow[];
  billingCycle?: BillingCycle;
  onUpgrade: () => void;
}) {
  const nextKey = PLAN_ORDER[PLAN_ORDER.indexOf(plan) + 1];
  const nextLimits = nextKey ? getPlanLimits(nextKey) : null;
  const nextPlan = nextKey ? getPlan(nextKey) : null;
  const all = rows(getPlanLimits(plan), nextLimits);
  // Fullest limits first, then the ones with no limit, then the features in the order given.
  const sorted = all
    .map((row, index) => ({
      row,
      index,
      ratio: "feature" in row ? null : usageRatio(row.used, row.limit),
      rank: "feature" in row ? -2 : (usageRatio(row.used, row.limit) ?? -1),
    }))
    .sort((a, b) => b.rank - a.rank || a.index - b.index);
  const counted = sorted.filter(({ row }) => !("feature" in row));
  const fullCount = counted.filter(({ row }) => !("feature" in row) && row.limit !== null && row.used >= row.limit).length;
  const nearCount = counted.filter(({ ratio }) => ratio !== null && ratio >= 0.8).length - fullCount;
  const meta = [
    fullCount > 0 ? `${fullCount} ${fullCount === 1 ? "limit" : "limits"} full` : null,
    nearCount > 0 ? `${nearCount}${fullCount > 0 ? "" : nearCount === 1 ? " limit" : " limits"} nearly full` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const price = nextPlan
    ? billingCycle === "yearly"
      ? `£${nextPlan.yearlyPrice}/yr`
      : `£${nextPlan.monthlyPrice}/mo`
    : null;
  // On phones the columns narrow and long labels wrap instead of being cut off.
  const nextCell = "w-[4.5rem] shrink-0 truncate sm:w-32";
  const usedCell = "flex w-24 shrink-0 items-center gap-2 sm:w-32";
  const rowClass = cn(plainTableRowClass, "max-sm:h-auto max-sm:min-h-9 max-sm:py-2");
  const labelClass = cn(plainCellClass, "flex-1 max-sm:whitespace-normal");
  const wrap = "max-sm:whitespace-normal";

  return (
    <SectionCard title="Usage" meta={meta || undefined}>
      <PlainTable
        label="Usage"
        head={
          <>
            <span className="flex-1">Limit</span>
            <span className={cn(usedCell, "truncate", wrap)}>{nextPlan ? `${getPlan(plan).label}, yours` : "Used"}</span>
            {nextPlan ? (
              <span className={cn(nextCell, wrap, "text-[#2383E2] dark:text-[#5B9FE8]")}>On {nextPlan.label}</span>
            ) : null}
          </>
        }
        footer={
          nextPlan && nextKey ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2">
              <span className={cn("min-w-0 text-[13px] leading-5", notion.label)}>{NEXT_PLAN_ADDS[nextKey]}</span>
              <Button size="sm" onClick={onUpgrade}>
                Upgrade for {price}
              </Button>
            </div>
          ) : undefined
        }
        footerClassName="h-auto min-h-11 bg-[#F4F4F2] dark:bg-[#242424]"
      >
        {sorted.map(({ row, ratio }) => {
          if ("feature" in row) {
            const nextOn = row.next === true || typeof row.next === "string";
            return (
              <div key={row.label} role="row" className={rowClass}>
                <span role="cell" className={labelClass}>{row.label}</span>
                <span role="cell" className={usedCell}>
                  <FeatureRing on={row.on} />
                  <span className={cn("truncate", wrap, row.on ? notion.label : notion.faint)}>
                    {row.on ? (row.value ?? "Included") : "Not included"}
                  </span>
                </span>
                {nextPlan ? (
                  <span role="cell" className={cn(nextCell, wrap, !row.on && nextOn ? "font-medium" : notion.label)}>
                    {typeof row.next === "string" ? row.next : row.next ? "Included" : "Not included"}
                  </span>
                ) : null}
              </div>
            );
          }
          const near = ratio !== null && ratio >= 0.8;
          return (
            <div key={row.label} role="row" className={rowClass}>
              <span role="cell" className={labelClass}>{row.label}</span>
              <span role="cell" className={usedCell}>
                {row.limit === null ? (
                  <UsageRing ratio={null} />
                ) : (
                  <span
                    role="progressbar"
                    aria-label={row.label}
                    aria-valuemin={0}
                    aria-valuemax={row.limit}
                    aria-valuenow={Math.min(row.used, row.limit)}
                    aria-valuetext={`${row.used} of ${row.limit}${row.used >= row.limit ? ", limit reached" : ""}`}
                    className="flex"
                  >
                    <UsageRing ratio={ratio} near={near} />
                  </span>
                )}
                <span className={cn("truncate tabular-nums", near ? nearText : row.limit === null ? notion.faint : notion.label)}>
                  {row.limit === null ? `${row.used} · no limit` : `${row.used} of ${row.limit}`}
                </span>
              </span>
              {nextPlan ? (
                <span role="cell" className={cn(nextCell, "tabular-nums", near ? "font-medium" : notion.label)}>
                  {row.next === null ? "No limit" : row.next}
                </span>
              ) : null}
            </div>
          );
        })}
      </PlainTable>
    </SectionCard>
  );
}

/** Billing's usage: the workspace-wide limits. */
export default function Usage({
  plan,
  usage,
  billingCycle,
  onUpgrade,
}: {
  plan: PlanKey;
  usage: BillingUsage;
  billingCycle: BillingCycle;
  onUpgrade: () => void;
}) {
  return (
    <UsageTable
      plan={plan}
      billingCycle={billingCycle}
      onUpgrade={onUpgrade}
      rows={(limits, next) => [
        { label: "Feedback boards", used: usage.boards, limit: limits.maxNonSystemBoards, next: next?.maxNonSystemBoards },
        { label: "Team members", used: usage.members, limit: limits.maxMembers, next: next?.maxMembers },
        { label: "Feedback tags", used: usage.tags, limit: limits.maxTags, next: next?.maxTags },
        { label: "Help collections", used: usage.helpCollections, limit: limits.maxHelpCollections, next: next?.maxHelpCollections },
        { label: "Published help articles", used: usage.helpArticles, limit: limits.maxHelpArticles, next: next?.maxHelpArticles },
        {
          label: "Integrations",
          feature: true,
          on: limits.allowIntegrations,
          value: `${usage.integrations === 0 ? "None" : usage.integrations} connected`,
          next: next?.allowIntegrations,
        },
      ]}
    />
  );
}
