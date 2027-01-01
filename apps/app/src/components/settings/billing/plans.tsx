"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@featul/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@featul/ui/components/dialog";
import { XMarkIcon } from "@/components/global/icons";
import type { PlanKey } from "@/lib/plan";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { usePhone } from "@/hooks/usePhone";
import BillingCycleSegment from "./BillingCycleSegment";
import PlanCheckoutButton from "./PlanCheckoutButton";
import PlansSheet from "./PlansSheet";
import Comparison, { folderQuietButtonClass } from "./comparison";
import { plansDialogSurfaceClass } from "./styles";
import { getPlan, type BillingCycle } from "./data";

type Props = {
  currentPlan: PlanKey;
  currentBillingCycle: BillingCycle;
  workspaceId?: string;
  workspaceSlug: string;
  canManageBilling: boolean;
  trialEligible: boolean;
  currentSubscriptionId?: string;
  /** `null` for a dialog opened from elsewhere, with no button of its own. */
  trigger?: ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function Plans(props: Props) {
  const [selectedBillingCycle, setBillingCycle] = useState<BillingCycle | null>(null);
  const billingCycle = selectedBillingCycle ?? props.currentBillingCycle;
  const phone = usePhone();

  const renderAction = (key: PlanKey) => (
    <PlanCheckoutButton
      {...props}
      plan={getPlan(key)}
      billingCycle={billingCycle}
      isCurrent={key === props.currentPlan && (key === "free" || billingCycle === props.currentBillingCycle)}
      className="h-10 w-full rounded-[10px] text-[13px] font-semibold"
      quietClassName={folderQuietButtonClass}
    />
  );

  const notes =
    !props.canManageBilling || props.currentPlan !== "free" ? (
      <>
        {!props.canManageBilling ? <p>Only the workspace owner can change the subscription.</p> : null}
        {props.currentPlan !== "free" ? <p>To move to Free, cancel your subscription in Manage billing.</p> : null}
      </>
    ) : null;

  if (phone) {
    return (
      <PlansSheet
        currentPlan={props.currentPlan}
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
        trigger={props.trigger === null ? null : (props.trigger ?? <Button>View plans</Button>)}
        open={props.open}
        onOpenChange={props.onOpenChange}
        renderAction={renderAction}
        notes={notes}
      />
    );
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.trigger === null ? null : (
        <DialogTrigger asChild>
          {props.trigger ?? <Button>View plans</Button>}
        </DialogTrigger>
      )}
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex max-h-[93dvh] w-[calc(100%-2rem)] max-w-[70rem] flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[70rem] dark:bg-background",
          plansDialogSurfaceClass,
        )}
      >
        {/* Title, billing switch and close share one row, so the close button never sits on a plan card. */}
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 px-5 pt-5 pb-2 sm:px-7 sm:pt-6">
          <DialogHeader className="min-w-0 flex-1 gap-0.5 text-left lg:flex-row lg:items-baseline lg:gap-3">
            <DialogTitle className="text-lg font-semibold tracking-tight sm:text-xl">
              A little more room to grow
            </DialogTitle>
            <DialogDescription>One flat price. No per-seat bill.</DialogDescription>
          </DialogHeader>
          <div className="order-last flex w-full items-center gap-3 sm:order-none sm:w-auto">
            <span className="text-xs text-muted-foreground max-sm:order-last">
              Yearly gets{" "}
              <strong className="font-semibold text-foreground">2 months free</strong>
            </span>
            <BillingCycleSegment billingCycle={billingCycle} onChange={setBillingCycle} />
          </div>
          <ActionTooltip label="Close">
            <DialogClose
              aria-label="Close plans"
              className="flex size-8.5 shrink-0 cursor-pointer items-center justify-center self-start rounded-[10px] bg-muted text-foreground/75 transition-colors hover:bg-accent hover:text-foreground sm:self-auto"
            >
              <XMarkIcon className="size-3.5" />
            </DialogClose>
          </ActionTooltip>
        </div>
        <div className="min-h-0 overflow-auto overscroll-contain">
          <Comparison
            currentPlan={props.currentPlan}
            billingCycle={billingCycle}
            renderAction={renderAction}
          />
        </div>
        {notes ? (
          <div className="shrink-0 space-y-1 border-t border-border/50 bg-muted/20 px-7 py-3.5 text-xs leading-relaxed text-muted-foreground">
            {notes}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
