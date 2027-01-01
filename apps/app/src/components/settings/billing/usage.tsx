"use client";

import type React from "react";
import { getPlanLimits } from "@featul/api/shared/plan";
import type { PlanKey } from "@/lib/plan";
import type { BillingUsage } from "@/types/billing";
import { cn } from "@featul/ui/lib/utils";
import SectionCard from "../global/SectionCard";
import { usageFillClass, usageTrackClass } from "./styles";
import { notion } from "@/components/requests/page/notion";
import { PlainTable, plainCellClass, plainTableRowClass, useSettingsPlain } from "../global/plain";
import { Button } from "@featul/ui/components/button";
import { type BillingCycle, getPlan, PLAN_ORDER } from "./data";

/*
 * The window's usage (Paper "Settings · Usage and Data options", Usage 4): quiet
 * rows, each with a small ring showing how full that limit is, fullest first. A
 * dotted ring means there is no limit. Amber from 80% full.
 */
export type PlainUsage = {
  label: string;
  used: number;
  limit: number | null;
  /** Replaces the "6 of 10" text, e.g. for a feature that isn't counted. */
  value?: React.ReactNode;
};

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

const plainUsageRowClass = "flex h-9 min-w-0 items-center gap-2.5 text-sm";

function PlainUsageRow({ label, used, limit, value }: PlainUsage) {
  const ratio = usageRatio(used, limit);
  const near = ratio !== null && ratio >= 0.8;
  const text =
    value ??
    (limit === null
      ? `${used === 0 ? "None" : used.toLocaleString()} · no limit`
      : used >= limit
        ? `${used} of ${limit} · full`
        : near
          ? `${used} of ${limit} · ${limit - used} left`
          : `${used} of ${limit}`);
  return (
    <div className={plainUsageRowClass}>
      {limit === null ? (
        <UsageRing ratio={null} />
      ) : (
        <span
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          aria-valuetext={`${used} of ${limit}${used >= limit ? ", limit reached" : ""}`}
          className="flex"
        >
          <UsageRing ratio={ratio} near={near} />
        </span>
      )}
      <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{label}</span>
      <span
        className={cn(
          "shrink-0 text-right text-[13px] tabular-nums",
          near ? "text-[#D9730D] dark:text-[#E59A5B]" : limit === null ? notion.faint : notion.label,
        )}
      >
        {text}
      </span>
    </div>
  );
}

/** Usage rows for the window, the fullest limit first and the unlimited ones last. */
export function PlainUsageList({ rows, children }: { rows: PlainUsage[]; children?: React.ReactNode }) {
  const sorted = rows
    .map((row, index) => ({ row, index, ratio: usageRatio(row.used, row.limit) }))
    .sort((a, b) => (b.ratio ?? -1) - (a.ratio ?? -1) || a.index - b.index);
  return (
    <div className="flex flex-col">
      {sorted.map(({ row }) => (
        <PlainUsageRow key={row.label} {...row} />
      ))}
      {children}
    </div>
  );
}

/** A plan feature row in the window's usage list. */
export function PlainFeatureRow({ label, on, children }: { label: string; on: boolean; children: React.ReactNode }) {
  return (
    <div className={plainUsageRowClass}>
      <FeatureRing on={on} />
      <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{label}</span>
      <span className={cn("shrink-0 text-[13px]", notion.faint)}>{children}</span>
    </div>
  );
}

/** One usage row: label on the left, a dotted meter with "used / included" on the right. */
export function UsageMeter({
  label,
  icon: Icon,
  used,
  limit,
  unit = "used",
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  used: number;
  limit: number | null;
  unit?: string;
}) {
  const plain = useSettingsPlain();
  if (plain) return <PlainUsageRow label={label} used={used} limit={limit} />;
  const atLimit = limit !== null && used >= limit;
  const percentage = limit === null ? 0 : Math.min(100, (used / Math.max(1, limit)) * 100);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div className="flex items-center gap-3 text-sm">
        <Icon className="size-4 text-muted-foreground" />
        {label}
      </div>
      <div className="w-40 sm:w-48">
        <div className="mb-2 flex items-baseline justify-between gap-2 text-xs tabular-nums">
          <span className={cn("font-medium", atLimit ? "text-amber-700 dark:text-amber-400" : "text-foreground")}>
            {used} {unit}
          </span>
          <span className="text-muted-foreground">{limit === null ? "Unlimited" : `${limit} included`}</span>
        </div>
        {limit !== null ? (
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={limit}
            aria-valuenow={Math.min(used, limit)}
            aria-valuetext={`${used} of ${limit} ${unit}${atLimit ? ", limit reached" : ""}`}
            className={usageTrackClass}
          >
            <div
              key={`${used}-${limit}`}
              className={cn(usageFillClass, atLimit ? "bg-amber-500" : "bg-primary")}
              style={{ width: `${percentage}%` }}
            />
          </div>
        ) : (
          <div className={usageTrackClass} />
        )}
      </div>
    </div>
  );
}

type UsageTableRow = {
  label: string;
  used: number;
  limit: number | null;
  /** The next plan's limit; `undefined` when there is no next plan. */
  next?: number | null;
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
 * plan the last column and the upgrade row go away.
 */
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
  const limits = getPlanLimits(plan);
  const nextKey = PLAN_ORDER[PLAN_ORDER.indexOf(plan) + 1];
  const nextLimits = nextKey ? getPlanLimits(nextKey) : null;
  const nextPlan = nextKey ? getPlan(nextKey) : null;
  const rows: UsageTableRow[] = [
    { label: "Feedback boards", used: usage.boards, limit: limits.maxNonSystemBoards, next: nextLimits?.maxNonSystemBoards },
    { label: "Team members", used: usage.members, limit: limits.maxMembers, next: nextLimits?.maxMembers },
    { label: "Feedback tags", used: usage.tags, limit: limits.maxTags, next: nextLimits?.maxTags },
    { label: "Help collections", used: usage.helpCollections, limit: limits.maxHelpCollections, next: nextLimits?.maxHelpCollections },
    { label: "Published help articles", used: usage.helpArticles, limit: limits.maxHelpArticles, next: nextLimits?.maxHelpArticles },
  ];
  const sorted = rows
    .map((row, index) => ({ row, index, ratio: usageRatio(row.used, row.limit) }))
    .sort((a, b) => (b.ratio ?? -1) - (a.ratio ?? -1) || a.index - b.index);
  const fullCount = sorted.filter(({ row }) => row.limit !== null && row.used >= row.limit).length;
  const nearCount = sorted.filter(({ ratio }) => ratio !== null && ratio >= 0.8).length - fullCount;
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
    <SectionCard
      title="Usage"
      meta={meta || undefined}
    >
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
        <div role="row" className={rowClass}>
          <span role="cell" className={labelClass}>Integrations</span>
          <span role="cell" className={usedCell}>
            <FeatureRing on={limits.allowIntegrations} />
            <span className={cn("truncate", wrap, limits.allowIntegrations ? notion.label : notion.faint)}>
              {limits.allowIntegrations
                ? `${usage.integrations === 0 ? "None" : usage.integrations} connected`
                : "Not included"}
            </span>
          </span>
          {nextLimits ? (
            <span
              role="cell"
              className={cn(nextCell, wrap, !limits.allowIntegrations && nextLimits.allowIntegrations ? "font-medium" : notion.label)}
            >
              {nextLimits.allowIntegrations ? "Included" : "Not included"}
            </span>
          ) : null}
        </div>
      </PlainTable>
    </SectionCard>
  );
}
