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

type Value = number | string | boolean | null;

/** Limits and features that differ between plans, grouped the way people scan for them. */
export const comparison: { title: string; rows: { label: string; value: (plan: PlanKey) => Value }[] }[] = [
  {
    title: "Team and feedback",
    rows: [
      { label: "Team members", value: (plan) => getPlanLimits(plan).maxMembers },
      { label: "Feedback boards", value: (plan) => getPlanLimits(plan).maxNonSystemBoards },
      { label: "Monthly feedback posts", value: (plan) => getPlanLimits(plan).monthlyPostLimit },
      { label: "Feedback tags", value: (plan) => getPlanLimits(plan).maxTags },
      { label: "File attachments", value: (plan) => getPlanLimits(plan).allowAttachments },
    ],
  },
  {
    title: "Changelog",
    rows: [
      { label: "Changelog entries", value: (plan) => getPlanLimits(plan).maxChangelogEntries },
      { label: "Changelog tags", value: (plan) => getPlanLimits(plan).maxChangelogTags },
    ],
  },
  {
    title: "Help center",
    rows: [
      { label: "Collections", value: (plan) => getPlanLimits(plan).maxHelpCollections },
      { label: "Published articles", value: (plan) => getPlanLimits(plan).maxHelpArticles },
      {
        label: "Draft articles from your website",
        value: (plan) => {
          const perMonth = getPlanLimits(plan).helpImportsPerMonth;
          return perMonth !== null ? `${perMonth} / month` : "1 at setup";
        },
      },
      { label: "Help articles in the widget", value: (plan) => getPlanLimits(plan).allowHelpWidget },
      { label: "Help center analytics", value: (plan) => getPlanLimits(plan).allowHelpAnalytics },
      { label: "Search insights and content gaps", value: (plan) => getPlanLimits(plan).allowHelpSearchInsights },
      { label: "Ask AI answers per month", value: (plan) => getPlanLimits(plan).monthlyHelpAiAnswers || false },
    ],
  },
  {
    title: "Brand and integrations",
    rows: [
      { label: "Custom domain", value: (plan) => getPlanLimits(plan).allowBranding },
      { label: "Branding controls", value: (plan) => getPlanLimits(plan).allowBranding },
      { label: "Remove Featul attribution", value: (plan) => getPlanLimits(plan).allowHidePoweredBy },
      { label: "Slack and Discord alerts", value: (plan) => getPlanLimits(plan).allowIntegrations },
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

/** A label column, then one fixed column per plan, shared by the cards, the table and the tints. */
const columnsClass = "grid grid-cols-[9.5rem_repeat(3,10.5rem)] sm:grid-cols-[minmax(0,1fr)_repeat(3,11.5rem)]";

/** On phones the plans scroll sideways, so the label column stays put over them. */
const stickyLabelClass =
  "max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:bg-background max-sm:shadow-[10px_0_12px_-10px_rgb(0_0_0/0.18)]";

/** The quiet button on a plan card, for the plan the workspace already has. */
export const folderQuietButtonClass =
  "flex h-10 w-full items-center justify-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-white text-[13px] font-semibold text-[var(--sub)]";

type Props = {
  currentPlan: PlanKey;
  billingCycle: BillingCycle;
  /** Title, description and billing switch, shown in the top-left corner beside the cards. */
  intro: ReactNode;
  renderAction: (plan: PlanKey) => ReactNode;
};

export default function Comparison({ currentPlan, billingCycle, intro, renderAction }: Props) {
  const yearly = billingCycle === "yearly";

  return (
    <div className="w-max px-5 pt-7 sm:w-auto sm:min-w-[46rem] sm:px-7">
      <div className="relative pb-3">
        {/* Each plan's colour runs down from its card behind the rows. */}
        <div
          aria-hidden
          className={cn(columnsClass, "pointer-events-none absolute inset-x-0 top-0 bottom-0")}
        >
          <div />
          {PLAN_ORDER.map((key) => (
            <div
              key={key}
              className="mx-1.5 rounded-lg bg-[color-mix(in_oklab,var(--tint)_32%,var(--background))] dark:bg-[color-mix(in_oklab,var(--tint)_14%,var(--background))]"
              style={{ "--tint": TONES[planTones[key]].fill } as CSSProperties}
            />
          ))}
        </div>

        <div role="table" aria-label="Plans and what each includes" className={cn(columnsClass, "relative")}>
          <div role="row" className="contents">
            <div role="columnheader" className={cn(stickyLabelClass, "flex flex-col justify-end pr-4 pb-1 sm:pr-6")}>
              {intro}
            </div>
            {PLAN_ORDER.map((key) => {
              const plan = getPlan(key);
              const colors = TONES[planTones[key]];
              const amount = yearly ? plan.yearlyPrice : plan.monthlyPrice;
              const saving = plan.monthlyPrice * 12 - plan.yearlyPrice;

              return (
                <div
                  key={key}
                  role="columnheader"
                  aria-label={`${plan.label} plan`}
                  className="relative mx-1.5 flex flex-col"
                  style={{ color: INK }}
                >
                  <div
                    className="relative flex flex-1 flex-col rounded-t-lg p-4"
                    style={{
                      backgroundColor: colors.fill,
                      boxShadow: `inset 0 1.5px 0 rgba(255,255,255,${colors.shine}), inset 0 0 0 1px ${colors.line}`,
                    }}
                  >
                    <Sand grain={colors.grain} />
                    <p className="relative pb-1 text-[13px] font-semibold">
                      {plan.label}
                      {currentPlan === key ? <span className="sr-only"> (current plan)</span> : null}
                    </p>
                    <p className="relative flex items-baseline gap-1 whitespace-nowrap">
                      <span
                        className={cn(
                          displayClass,
                          "leading-[58px] tracking-[-0.02em]",
                          // Yearly prices run to three digits, so every card steps down together to stay level.
                          yearly ? "text-[44px]" : "text-[56px]",
                        )}
                      >
                        £<Counter value={amount} />
                      </span>
                      <span className="text-[13px]" style={{ color: colors.sub }}>
                        / {yearly ? "year" : "month"}
                      </span>
                    </p>
                    <p className="relative pt-0.5 pb-3.5 text-[13px] leading-snug" style={{ color: colors.sub }}>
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
                      {renderAction(key)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {comparison.map((group) => (
            <div key={group.title} role="rowgroup" className="contents">
              <div role="row" className="contents">
                <div
                  role="rowheader"
                  className="col-span-full text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase"
                >
                  <span className={cn(stickyLabelClass, "block pt-5 pb-1.5 max-sm:w-[9.5rem]")}>{group.title}</span>
                </div>
              </div>
              {group.rows.map((row) => (
                <div key={row.label} role="row" className="contents">
                  <div role="rowheader" className={cn(stickyLabelClass, "flex min-h-9.5 items-center pr-4 text-[13px] text-foreground")}>
                    {row.label}
                  </div>
                  {PLAN_ORDER.map((key) => (
                    <div
                      key={key}
                      role="cell"
                      className="flex min-h-9.5 items-center justify-center px-3 text-center text-[13px] tabular-nums text-foreground"
                    >
                      <CellValue value={row.value(key)} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-[21rem] pt-5 pb-6 max-sm:sticky max-sm:left-5 max-sm:w-[calc(100vw-4.5rem)]">
        <p className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">In every plan</p>
        <p className="pt-1.5 text-xs leading-relaxed text-muted-foreground">{includedEverywhere.join(", ")}.</p>
      </div>
    </div>
  );
}

function CellValue({ value }: { value: Value }) {
  if (value === null) return <>Unlimited</>;
  if (value === true) {
    return (
      <>
        <span aria-hidden className="flex size-4.5 items-center justify-center rounded-full bg-foreground text-background">
          <CheckIcon className="size-3" />
        </span>
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (value === false) {
    return (
      <>
        <span aria-hidden className="h-0.5 w-3 rounded-full bg-foreground/25" />
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return <>{value}</>;
}
