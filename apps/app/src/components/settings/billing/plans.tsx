"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@featul/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@featul/ui/components/dialog";
import type { PlanKey } from "@/lib/plan";
import { cn } from "@featul/ui/lib/utils";
import BillingCycleSegment from "./BillingCycleSegment";
import PlanCheckoutButton from "./PlanCheckoutButton";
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

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.trigger === null ? null : (
        <DialogTrigger asChild>
          {props.trigger ?? <Button>View plans</Button>}
        </DialogTrigger>
      )}
      <DialogContent
        className={cn(
          "flex max-h-[86dvh] w-[calc(100%-2rem)] max-w-[60rem] flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[60rem] dark:bg-background",
          plansDialogSurfaceClass,
        )}
      >
        <div className="min-h-0 overflow-auto overscroll-contain">
          <Comparison
            currentPlan={props.currentPlan}
            billingCycle={billingCycle}
            intro={
              <>
                <DialogHeader className="gap-1.5 text-left">
                  <DialogTitle className="text-lg font-semibold tracking-tight sm:text-xl">
                    A little more room to grow
                  </DialogTitle>
                  <DialogDescription>
                    One flat price. No per-seat bill.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-4">
                  <BillingCycleSegment
                    billingCycle={billingCycle}
                    onChange={setBillingCycle}
                  />
                  <span className="text-xs text-muted-foreground">
                    Yearly gets{" "}
                    <strong className="font-semibold text-foreground">
                      2 months free
                    </strong>
                  </span>
                </div>
              </>
            }
            renderAction={(key) => (
              <PlanCheckoutButton
                {...props}
                plan={getPlan(key)}
                billingCycle={billingCycle}
                isCurrent={
                  key === props.currentPlan &&
                  (key === "free" || billingCycle === props.currentBillingCycle)
                }
                className="h-10 w-full rounded-[10px] text-[13px] font-semibold"
                quietClassName={folderQuietButtonClass}
              />
            )}
          />
        </div>
        {!props.canManageBilling || props.currentPlan !== "free" ? (
          <div className="shrink-0 space-y-1 border-t border-border/50 bg-muted/20 px-7 py-3.5 text-xs leading-relaxed text-muted-foreground">
            {!props.canManageBilling ? (
              <p>Only the workspace owner can change the subscription.</p>
            ) : null}
            {props.currentPlan !== "free" ? (
              <p>To move to Free, cancel your subscription in Manage billing.</p>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
