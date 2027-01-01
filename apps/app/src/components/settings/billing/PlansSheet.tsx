"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Drawer } from "vaul";
import { cn } from "@featul/ui/lib/utils";
import { XMarkIcon } from "@/components/global/icons";
import type { PlanKey } from "@/lib/plan";
import BillingCycleSegment from "./BillingCycleSegment";
import { PlanCard, PlanGroup, comparison, includedEverywhere } from "./comparison";
import { PLAN_ORDER, getPlan, type BillingCycle } from "./data";

type Props = {
  currentPlan: PlanKey;
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  /** `null` for a sheet opened from elsewhere, with no button of its own. */
  trigger: ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  renderAction: (plan: PlanKey) => ReactNode;
  /** Owner-only and cancellation notes, shown under the list. */
  notes: ReactNode;
};

/** The plan to show first: the next one up, or Professional once the workspace has it. */
function firstPlanIndex(currentPlan: PlanKey) {
  return Math.min(PLAN_ORDER.indexOf(currentPlan) + 1, PLAN_ORDER.length - 1);
}

/** The plans on a phone: a tall bottom sheet with one price card at a time, swiped sideways. */
export default function PlansSheet(props: Props) {
  return (
    <Drawer.Root open={props.open} onOpenChange={props.onOpenChange}>
      {props.trigger === null ? null : <Drawer.Trigger asChild>{props.trigger}</Drawer.Trigger>}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col rounded-t-[22px] bg-background outline-none">
          <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-[#DCDBD8] dark:bg-white/15" />
          <div className="flex shrink-0 items-start gap-3 px-5 pt-3">
            <div className="min-w-0 flex-1">
              <Drawer.Title className="text-[17px] leading-[22px] font-semibold tracking-[-0.01em] text-foreground">
                A little more room to grow
              </Drawer.Title>
              <Drawer.Description className="pt-0.5 text-[13px] text-muted-foreground">
                One flat price. No per-seat bill.
              </Drawer.Description>
            </div>
            <Drawer.Close
              aria-label="Close plans"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-muted text-foreground/75"
            >
              <XMarkIcon className="size-3.5" />
            </Drawer.Close>
          </div>
          <div className="flex shrink-0 items-center gap-3 px-5 pt-3.5">
            <BillingCycleSegment
              billingCycle={props.billingCycle}
              onChange={props.onBillingCycleChange}
              className="flex-1"
              itemClassName="flex-1 justify-center"
            />
            <span className="shrink-0 text-xs text-muted-foreground">
              Yearly gets <strong className="font-semibold text-foreground">2 months free</strong>
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
            <PlanCarousel {...props} />
            <div className="px-5 pt-6">
              <p className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">In every plan</p>
              <p className="pt-1.5 text-xs leading-relaxed text-muted-foreground">{includedEverywhere.join(", ")}.</p>
              <div className="space-y-1 pt-4 text-xs leading-relaxed text-muted-foreground">{props.notes}</div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Cards that snap to the middle, dots under them, and the list for whichever card is showing. */
function PlanCarousel({ currentPlan, billingCycle, renderAction }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(() => firstPlanIndex(currentPlan));
  const plan = PLAN_ORDER[active] ?? currentPlan;

  /** Distance from one card to the next. */
  const step = () => {
    const first = scroller.current?.firstElementChild as HTMLElement | null;
    const gap = scroller.current ? parseFloat(getComputedStyle(scroller.current).columnGap) || 0 : 0;
    return first ? first.offsetWidth + gap : 1;
  };

  // Opens on the suggested plan without animating there.
  useEffect(() => {
    scroller.current?.scrollTo({ left: firstPlanIndex(currentPlan) * step() });
  }, [currentPlan]);

  const show = (index: number) => {
    scroller.current?.scrollTo({ left: index * step(), behavior: "smooth" });
  };

  return (
    <>
      <div
        ref={scroller}
        data-vaul-no-drag
        onScroll={(event) => {
          const index = Math.round(event.currentTarget.scrollLeft / step());
          setActive(Math.max(0, Math.min(index, PLAN_ORDER.length - 1)));
        }}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain px-[11vw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PLAN_ORDER.map((key) => (
          <div key={key} className="flex w-[78vw] shrink-0 snap-center">
            <PlanCard
              planKey={key}
              currentPlan={currentPlan}
              billingCycle={billingCycle}
              action={renderAction(key)}
              className="w-full rounded-2xl"
              priceClassName="text-[64px] leading-[68px]"
            />
          </div>
        ))}
      </div>

      <div className="flex justify-center pt-1">
        {PLAN_ORDER.map((key, index) => (
          <button
            key={key}
            type="button"
            aria-label={`Show ${getPlan(key).label}`}
            aria-current={index === active}
            onClick={() => show(index)}
            className="flex h-7 cursor-pointer items-center px-[3px]"
          >
            <span
              className={cn(
                "h-1.5 rounded-full transition-[width,background-color] duration-200",
                index === active ? "w-[18px] bg-foreground" : "w-1.5 bg-foreground/20",
              )}
            />
          </button>
        ))}
      </div>

      <div className="flex flex-col pt-2">
        <p className="px-5 text-[13px] font-semibold text-foreground">{getPlan(plan).label} includes</p>
        {comparison.map((group) => (
          <PlanGroup key={group.title} title={group.title} features={group.rows.map((row) => row(plan))} />
        ))}
      </div>
    </>
  );
}
