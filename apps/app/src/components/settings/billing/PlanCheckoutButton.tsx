"use client"

import React from "react"
import { authClient } from "@featul/auth/client"
import { toast } from "sonner"
import { LoadingButton } from "@/components/global/LoadingButton"
import { type BillingCycle, type PlanOption } from "./data"
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog"

type PlanCheckoutButtonProps = {
  plan: PlanOption
  billingCycle: BillingCycle
  isCurrent: boolean
  workspaceId?: string
  workspaceSlug: string
  canManageBilling: boolean
  trialEligible: boolean
  currentSubscriptionId?: string
  className?: string
  /** When set, the current and Free plans show a plain disabled button with these classes. */
  quietClassName?: string
}

export default function PlanCheckoutButton({
  plan,
  billingCycle,
  isCurrent,
  workspaceId,
  workspaceSlug,
  canManageBilling,
  trialEligible,
  currentSubscriptionId,
  className,
  quietClassName,
}: PlanCheckoutButtonProps) {
  const [isCheckingOut, setIsCheckingOut] = React.useState(false)
  const isFreePlan = plan.id === "free"

  const handleCheckout = async () => {
    if (isCheckingOut) return
    if (!workspaceId) {
      toast.error("Workspace not found")
      return
    }
    if (!canManageBilling) {
      toast.error("Only the workspace owner can manage billing")
      return
    }
    if (isFreePlan) {
      toast.error("Free plan doesn't require checkout")
      return
    }

    try {
      setIsCheckingOut(true)
      const billingUrl = `${window.location.origin}/workspaces/${workspaceSlug}/settings/billing`
      const { error, data } = await authClient.subscription.upgrade({
        plan: plan.id,
        annual: billingCycle === "yearly",
        referenceId: workspaceId,
        subscriptionId: currentSubscriptionId,
        successUrl: billingUrl,
        cancelUrl: billingUrl,
        returnUrl: `${window.location.origin}/api/billing/success?workspaceId=${encodeURIComponent(workspaceId)}`,
        disableRedirect: true,
      })

      if (error) {
        toast.error(error.message || "Failed to start checkout")
        return
      }

      if (!data?.url) {
        toast.error("Checkout URL missing")
        return
      }

      captureAnalyticsEvent(analyticsEvents.billingCheckoutStarted, {
        workspace_id: workspaceId,
        workspace_slug: workspaceSlug,
        plan: plan.id,
        billing_cycle: billingCycle,
      })
      window.location.href = data.url
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to start checkout"
      toast.error(message)
    } finally {
      setIsCheckingOut(false)
    }
  }

  if (quietClassName && (isCurrent || isFreePlan)) {
    return (
      <button type="button" disabled className={quietClassName}>
        {isCurrent ? "Current plan" : "Free plan"}
      </button>
    )
  }

  if (isCurrent) {
    return (
      <LoadingButton variant="nav" disabled className={className}>
        Current
      </LoadingButton>
    )
  }

  if (isFreePlan) {
    return (
      <LoadingButton variant="nav" disabled className={className}>
        Free plan
      </LoadingButton>
    )
  }

  return (
    <LoadingButton
      variant="default"
      className={className}
      loading={isCheckingOut}
      disabled={!canManageBilling || isCurrent || isCheckingOut}
      onClick={handleCheckout}
    >
      {plan.trialDays && trialEligible ? `Start ${plan.trialDays}-day free trial` : "Choose plan"}
    </LoadingButton>
  )
}
