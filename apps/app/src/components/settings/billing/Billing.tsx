"use client";

import React from "react";
import { authClient, useSession } from "@featul/auth/client";
import { toast } from "sonner";
import { LoadingButton } from "@/components/global/LoadingButton";
import { normalizePlan } from "@/lib/plan";
import Plans from "./plans";
import Usage from "./usage";
import type { BillingUsage } from "@/types/billing";
import { type BillingCycle, getPlan } from "./data";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain";

type BillingSubscription = {
  id: string;
  plan: string;
  status: string;
  stripeSubscriptionId?: string | null;
  billingInterval?: string | null;
  periodEnd?: string | Date | null;
  cancelAtPeriodEnd?: boolean | null;
  trialEnd?: string | Date | null;
};

type BillingSectionProps = {
  slug: string;
  currentPlan?: string;
  workspaceId?: string;
  workspaceOwnerId?: string;
  initialSubscription?: BillingSubscription | null;
  usage?: BillingUsage;
  trialEligible?: boolean;
};

export default function BillingSection({
  slug,
  currentPlan,
  workspaceId,
  workspaceOwnerId,
  initialSubscription = null,
  trialEligible = false,
  usage,
}: BillingSectionProps) {
  const normalizedPlan = normalizePlan(String(currentPlan || "free"));
  const activePlan = getPlan(normalizedPlan);
  const initialBillingCycle: BillingCycle =
    initialSubscription?.billingInterval === "year" ? "yearly" : "monthly";
  const subscription = initialSubscription;
  const [isOpeningPortal, setIsOpeningPortal] = React.useState(false);
  const [plansOpen, setPlansOpen] = React.useState(false);
  const { data: session } = useSession();
  const plain = useSettingsPlain();

  const isOwner = Boolean(
    workspaceOwnerId &&
    session?.user?.id &&
    workspaceOwnerId === session.user.id,
  );

  const handleOpenPortal = async () => {
    if (!workspaceId || !isOwner || isOpeningPortal) return;

    try {
      setIsOpeningPortal(true);
      const returnUrl = `${window.location.origin}/api/billing/success?workspaceId=${encodeURIComponent(workspaceId)}`;
      const { data, error } = await authClient.subscription.billingPortal({
        referenceId: workspaceId,
        returnUrl,
        disableRedirect: true,
      });

      if (error) {
        toast.error(error.message || "Failed to open billing portal");
        return;
      }

      if (!data?.url) {
        toast.error("Billing portal URL missing");
        return;
      }

      captureAnalyticsEvent(analyticsEvents.billingPortalOpened, {
        workspace_id: workspaceId,
        workspace_slug: slug,
      });
      window.location.href = data.url;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to open billing portal";
      toast.error(message);
    } finally {
      setIsOpeningPortal(false);
    }
  };

  const currentBillingCycle: BillingCycle =
    subscription?.billingInterval === "year"
      ? "yearly"
      : subscription?.billingInterval === "month"
        ? "monthly"
        : initialBillingCycle;
  const currentAmount =
    currentBillingCycle === "yearly"
      ? activePlan.yearlyPrice
      : activePlan.monthlyPrice;
  const trialEndLabel =
    subscription?.status === "trialing" ? formatBillingDate(subscription.trialEnd) : null;
  const periodEndLabel = formatBillingDate(subscription?.periodEnd);
  const failed = subscription?.status === "past_due" || subscription?.status === "unpaid";
  const ending = Boolean(subscription?.cancelAtPeriodEnd && periodEndLabel);

  // Paper "Settings · Billing options", Billing 4: the plan as a heading with its
  // price and renewal in one line, then usage beside what the next plan gives.
  const planLine = trialEndLabel
    ? `Trial until ${trialEndLabel}`
    : normalizedPlan === "free"
      ? "Free forever"
      : [
          `£${currentAmount} ${currentBillingCycle === "yearly" ? "a year" : "a month"}`,
          periodEndLabel ? `${ending ? "ends" : "renews"} on ${periodEndLabel}` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const content = (
    <div className={plainGroupsClass}>
      <section className="flex flex-col gap-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className={cn("text-xl leading-7 font-semibold tracking-tight", notion.text)}>{activePlan.label}</h3>
            <p className={cn("text-[13px] leading-5", notion.label)}>{planLine}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            {subscription ? (
              <LoadingButton
                variant="nav"
                loading={isOpeningPortal}
                disabled={!isOwner || isOpeningPortal}
                onClick={handleOpenPortal}
              >
                Manage billing
              </LoadingButton>
            ) : null}
            <Plans
              trigger={<Button>Change plan</Button>}
              open={plansOpen}
              onOpenChange={setPlansOpen}
              currentPlan={normalizedPlan}
              currentBillingCycle={currentBillingCycle}
              workspaceId={workspaceId}
              workspaceSlug={slug}
              canManageBilling={isOwner}
              trialEligible={trialEligible}
              currentSubscriptionId={subscription?.stripeSubscriptionId || undefined}
            />
          </div>
        </div>
        {failed ? (
          <p role="alert" className="pt-1 text-[13px] leading-5 text-[#D44C47] dark:text-[#F07B74]">
            Your payment failed. Open Manage billing to update your payment method and pay the outstanding invoice.
          </p>
        ) : null}
        {ending ? (
          <p className={cn("pt-1 text-[13px] leading-5", notion.faint)}>
            You can restore your subscription in Manage billing before then.
          </p>
        ) : null}
      </section>
      {usage ? (
        <Usage
          plan={normalizedPlan}
          usage={usage}
          billingCycle={currentBillingCycle}
          onUpgrade={() => setPlansOpen(true)}
        />
      ) : null}
    </div>
  );

  // The phone settings page gets the window's design too.
  if (plain) return content;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  );
}

function formatBillingDate(value: string | Date | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}
