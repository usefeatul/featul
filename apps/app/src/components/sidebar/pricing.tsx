"use client";

import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@featul/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@featul/ui/components/tooltip";
import { PlanIcon } from "@/components/global/icons";
import Plans from "@/components/settings/billing/plans";
import { getPricingDetails } from "@/lib/billing.actions";
import type { PlanKey } from "@/lib/plan";

export default function Pricing({
  slug,
  collapsed,
  plan,
  triggerClassName,
  children = "View plans",
}: {
  slug: string;
  collapsed: boolean;
  plan: PlanKey;
  /** Styles the expanded sidebar's button to match the card it sits on. */
  triggerClassName?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pending = useRef(false);
  const [details, setDetails] =
    useState<Awaited<ReturnType<typeof getPricingDetails>>>();

  const handleOpenChange = async (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) return;
    if (pending.current) return;
    pending.current = true;
    try {
      setDetails(await getPricingDetails(slug));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load plans",
      );
    } finally {
      pending.current = false;
    }
  };

  const trigger = collapsed ? (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label="View upgrade plans"
      className="text-amber-500 hover:text-amber-600 dark:bg-transparent dark:text-amber-400 dark:hover:text-amber-300"
    >
      <PlanIcon className="size-5" />
    </Button>
  ) : (
    <button type="button" className={triggerClassName}>
      {children}
    </button>
  );

  const plans = (
    <Plans
      currentPlan={plan}
      currentBillingCycle="monthly"
      workspaceSlug={slug}
      canManageBilling={false}
      trialEligible={false}
      {...details}
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        collapsed ? <TooltipTrigger asChild>{trigger}</TooltipTrigger> : trigger
      }
    />
  );

  return collapsed ? (
    <Tooltip>
      {plans}
      <TooltipContent side="right" sideOffset={10}>
        View plans
      </TooltipContent>
    </Tooltip>
  ) : (
    plans
  );
}
