"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
  open: openProp,
  onOpenChange,
}: {
  slug: string;
  collapsed: boolean;
  plan: PlanKey;
  /** Styles the expanded sidebar's button to match the card it sits on. */
  triggerClassName?: string;
  children?: ReactNode;
  /** Opens the plans from elsewhere, such as a menu item; there is then no button. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const controlled = openProp !== undefined;
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlled ? openProp : ownOpen;
  const pending = useRef(false);
  const [details, setDetails] =
    useState<Awaited<ReturnType<typeof getPricingDetails>>>();

  // The prices load each time the plans open, however they were opened.
  useEffect(() => {
    if (!open || pending.current) return;
    pending.current = true;
    getPricingDetails(slug)
      .then(setDetails)
      .catch((error: unknown) => {
        toast.error(
          error instanceof Error ? error.message : "Unable to load plans",
        );
      })
      .finally(() => {
        pending.current = false;
      });
  }, [open, slug]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (controlled) onOpenChange?.(nextOpen);
    else setOwnOpen(nextOpen);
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
        controlled
          ? null
          : collapsed
            ? <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            : trigger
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
