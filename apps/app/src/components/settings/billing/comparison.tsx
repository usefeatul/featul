"use client";

import type { CSSProperties, ReactNode } from "react";
import Counter from "./counter";
import { cn } from "@featul/ui/lib/utils";
import { getPlanLimits } from "@featul/api/shared/plan";
import { CheckIcon } from "@/components/global/icons";
import { Sand } from "@/components/brand/sand";
import { TONES, type ToneName } from "@/components/brand/tones";
import { displayClass } from "@/components/brand/display";
import type { PlanKey } from "@/lib/plan";
import { PLAN_ORDER, getPlan, type BillingCycle } from "./data";

type Feature = { text: string; included: boolean };

/** "5 team members", or "Unlimited team members" when the plan has no cap. */
function count(limit: number | null, noun: string): Feature {
  return { text: limit === null ? `Unlimited ${noun}` : `${limit} ${noun}`, included: true };
}

function flag(included: boolean, text: string): Feature {
  return { text, included };
}

/** What each plan gets, grouped the way people scan for them. Every plan lists the same rows, so they line up across. */
export const comparison: { title: string; rows: ((plan: PlanKey) => Feature)[] }[] = [
  {
    title: "Team and feedback",
    rows: [
      (plan) => count(getPlanLimits(plan).maxMembers, "team members"),
      (plan) => count(getPlanLimits(plan).maxNonSystemBoards, "feedback boards"),
      (plan) => {
        const limit = getPlanLimits(plan).monthlyPostLimit;
        return { text: limit === null ? "Unlimited feedback posts" : `${limit} feedback posts a month`, included: true };
      },
      (plan) => count(getPlanLimits(plan).maxTags, "feedback tags"),
      (plan) => flag(getPlanLimits(plan).allowAttachments, "File attachments"),
    ],
  },
  {
    title: "Changelog",
    rows: [
      (plan) => count(getPlanLimits(plan).maxChangelogEntries, "changelog entries"),
      (plan) => count(getPlanLimits(plan).maxChangelogTags, "changelog tags"),
    ],
  },
  {
    title: "Help center",
    rows: [
      (plan) => count(getPlanLimits(plan).maxHelpCollections, "collections"),
      (plan) => count(getPlanLimits(plan).maxHelpArticles, "published articles"),
      (plan) => {
        const perMonth = getPlanLimits(plan).helpImportsPerMonth;
        return {
          text: perMonth !== null ? `${perMonth} article drafts a month from your site` : "Article drafts from your site at setup",
          included: true,
        };
      },
      (plan) => flag(getPlanLimits(plan).allowHelpWidget, "Help articles in the widget"),
      (plan) => flag(getPlanLimits(plan).allowHelpAnalytics, "Help center analytics"),
      (plan) => flag(getPlanLimits(plan).allowHelpSearchInsights, "Search insights and content gaps"),
      (plan) => {
        const answers = getPlanLimits(plan).monthlyHelpAiAnswers;
        return answers > 0 ? { text: `${answers} Ask AI answers a month`, included: true } : flag(false, "Ask AI answers");
      },
    ],
  },
  {
    title: "Brand and integrations",
    rows: [
      (plan) => flag(getPlanLimits(plan).allowBranding, "Custom domain"),
      (plan) => flag(getPlanLimits(plan).allowBranding, "Branding controls"),
      (plan) => flag(getPlanLimits(plan).allowHidePoweredBy, "Remove Featul attribution"),
      (plan) => flag(getPlanLimits(plan).allowIntegrations, "Slack and Discord alerts"),
    ],
  },
];

/**
 * Set by board settings and member permissions rather than the subscription
 * (see the board, post, comment and widget routers), so every plan has them.
 */
export const includedEverywhere = [
  "Private boards",
  "anonymous posting",
  "hidden member identities",
  "moderation",
  "voting and comments",
  "internal comments",
  "merging duplicates",
  "public roadmap",
  "in-app widget",
  "CSV import and export",
];

/** The website's colourways, one per plan, as on its pricing cards. Same in light and dark mode. */
const planTones = {
  free: "sky",
  starter: "yellow",
  professional: "lilac",
} satisfies Record<PlanKey, ToneName>;

const INK = "#0B1E40";

/** The card, a heading and the rows of each group, and the padding under the last row. */
const ROW_COUNT = 1 + comparison.reduce((total, group) => total + 1 + group.rows.length, 0) + 1;

/** The quiet button on a plan card, for the plan the workspace already has. */
export const folderQuietButtonClass =
  "flex h-10 w-full items-center justify-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-white text-[13px] font-semibold text-[var(--sub)]";

type Props = {
  currentPlan: PlanKey;
  billingCycle: BillingCycle;
  renderAction: (plan: PlanKey) => ReactNode;
};

export default function Comparison({ currentPlan, billingCycle, renderAction }: Props) {
  return (
    <div className="px-5 pt-4 sm:px-7">
      {/*
        On phones the plans stack. From sm up they sit side by side, and each column
        shares the grid's rows, so a row lines up across plans even when its text wraps.
      */}
      <div className="flex flex-col gap-4 sm:grid sm:grid-cols-3 sm:gap-x-3 sm:gap-y-0">
        {PLAN_ORDER.map((key) => (
            <section
              key={key}
              aria-labelledby={`plan-${key}`}
              className="flex flex-col overflow-hidden rounded-lg bg-[color-mix(in_oklab,var(--tint)_32%,var(--background))] sm:grid sm:grid-rows-subgrid dark:bg-[color-mix(in_oklab,var(--tint)_14%,var(--background))]"
              style={{ "--tint": TONES[planTones[key]].fill, gridRow: `span ${ROW_COUNT}` } as CSSProperties}
            >
              <PlanCard
                planKey={key}
                currentPlan={currentPlan}
                billingCycle={billingCycle}
                action={renderAction(key)}
                className="rounded-t-lg"
              />

              {comparison.map((group) => (
                <PlanGroup key={group.title} title={group.title} features={group.rows.map((row) => row(key))} />
              ))}
              <div aria-hidden className="h-5" />
            </section>
        ))}
      </div>

      <div className="max-w-[34rem] pt-5 pb-6">
        <p className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">In every plan</p>
        <p className="pt-1.5 text-xs leading-relaxed text-muted-foreground">{includedEverywhere.join(", ")}.</p>
      </div>
    </div>
  );
}

/** A plan's coloured price card: name, price for the cycle, tagline or yearly saving, and its button. */
export function PlanCard({
  planKey,
  currentPlan,
  billingCycle,
  action,
  className,
  priceClassName = "text-[48px] leading-[56px] lg:text-[64px] lg:leading-[68px]",
}: {
  planKey: PlanKey;
  currentPlan: PlanKey;
  billingCycle: BillingCycle;
  action: ReactNode;
  className?: string;
  priceClassName?: string;
}) {
  const plan = getPlan(planKey);
  const colors = TONES[planTones[planKey]];
  const yearly = billingCycle === "yearly";
  const amount = yearly ? plan.yearlyPrice : plan.monthlyPrice;
  const saving = plan.monthlyPrice * 12 - plan.yearlyPrice;

  return (
    <div
      className={cn("relative flex flex-col p-5", className)}
      style={{
        color: INK,
        backgroundColor: colors.fill,
        boxShadow: `inset 0 1.5px 0 rgba(255,255,255,${colors.shine}), inset 0 0 0 1px ${colors.line}`,
      }}
    >
      <Sand grain={colors.grain} />
      <h3 id={`plan-${planKey}`} className="relative pb-1 text-sm font-semibold">
        {plan.label}
        {currentPlan === planKey ? <span className="sr-only"> (current plan)</span> : null}
      </h3>
      <p className="relative flex flex-wrap items-baseline gap-x-1.5">
        <span className={cn(displayClass, "tracking-[-0.02em] whitespace-nowrap", priceClassName)}>
          £<Counter value={amount} />
        </span>
        <span className="text-[13px]" style={{ color: colors.sub }}>
          / {yearly ? "year" : "month"}
        </span>
      </p>
      <p className="relative pt-1 pb-4 text-[13px] leading-snug" style={{ color: colors.sub }}>
        {yearly && saving > 0 ? `Save £${saving} a year` : plan.tagline}
      </p>
      <div
        className="relative mt-auto"
        style={
          {
            "--primary": INK,
            "--primary-foreground": "#FFFFFF",
            "--line": colors.line,
            "--sub": colors.sub,
          } as CSSProperties
        }
      >
        {action}
      </div>
    </div>
  );
}

/**
 * A group heading and its rows. `contents` leaves each one as its own row of the
 * column's subgrid, or of whatever flex column holds it.
 */
export function PlanGroup({ title, features }: { title: string; features: Feature[] }) {
  return (
    <>
      <p className="px-5 pt-5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {title}
      </p>
      <ul role="list" aria-label={title} className="contents">
        {features.map((feature) => (
          <li
            key={feature.text}
            className={cn(
              "flex min-h-8.5 items-center gap-2.5 px-5 py-1 text-[13px] leading-snug",
              feature.included ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {feature.included ? (
              <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                <CheckIcon className="size-2.5" />
              </span>
            ) : (
              <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
                <span className="h-0.5 w-2.5 rounded-full bg-foreground/25" />
              </span>
            )}
            <span>
              {feature.text}
              {feature.included ? null : <span className="sr-only"> (not included)</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
