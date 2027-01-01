"use client";

import type React from "react";
import { getPlanLimits } from "@featul/api/shared/plan";
import {
  ArticleIcon,
  BoardIcon,
  BookIcon,
  MemberIcon,
  TagIcon,
  IntegrationIcon,
} from "@/components/global/icons";
import type { PlanKey } from "@/lib/plan";
import type { BillingUsage } from "@/types/billing";
import { cn } from "@featul/ui/lib/utils";
import SectionCard from "../global/SectionCard";
import { usageFillClass, usageTrackClass } from "./styles";
import { notion } from "@/components/requests/page/notion";
import { useSettingsPlain } from "../global/plain";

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

export default function Usage({
  plan,
  usage,
}: {
  plan: PlanKey;
  usage: BillingUsage;
}) {
  const plain = useSettingsPlain();
  const limits = getPlanLimits(plan);
  const rows = [
    {
      label: "Feedback boards",
      icon: BoardIcon,
      used: usage.boards,
      limit: limits.maxNonSystemBoards,
    },
    {
      label: "Team members",
      icon: MemberIcon,
      used: usage.members,
      limit: limits.maxMembers,
    },
    {
      label: "Feedback tags",
      icon: TagIcon,
      used: usage.tags,
      limit: limits.maxTags,
    },
    {
      label: "Help collections",
      icon: BookIcon,
      used: usage.helpCollections,
      limit: limits.maxHelpCollections,
    },
    {
      label: "Published help articles",
      icon: ArticleIcon,
      used: usage.helpArticles,
      limit: limits.maxHelpArticles,
    },
  ];

  if (plain) {
    return (
      <SectionCard title="Usage">
        <PlainUsageList rows={rows.map(({ label, used, limit }) => ({ label, used, limit }))}>
          <PlainFeatureRow label="Integrations" on={limits.allowIntegrations}>
            {limits.allowIntegrations
              ? `${usage.integrations === 0 ? "None" : usage.integrations} connected · no limit`
              : "Paid plans"}
          </PlainFeatureRow>
        </PlainUsageList>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Workspace usage" contentClassName="py-0">
      <div className="-mx-5">
        {rows.map((row) => (
          <UsageMeter key={row.label} {...row} />
        ))}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm">
          <div className="flex items-center gap-3">
            <IntegrationIcon className="size-4 text-muted-foreground" />
            Integrations
          </div>
          <span className="text-xs text-muted-foreground">
            {limits.allowIntegrations
              ? `${usage.integrations} connected · Included`
              : `${usage.integrations} connected · Paid plans`}
          </span>
        </div>
      </div>
    </SectionCard>
  );
}
