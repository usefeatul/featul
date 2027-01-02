import { cn } from "@featul/ui/lib/utils";

/**
 * The portal's raised one-line pill, shared by the idea composer and the help centre's ask box:
 * a shade off the page in dark mode, a white pill on a hairline ring in light, both with a soft lift.
 */
export const raisedPillClass = cn(
  "h-11 rounded-full transition-[box-shadow,background-color]",
  "bg-white shadow-[0_0_0_1px_rgba(15,15,15,0.07),0_1px_2px_rgba(15,15,15,0.06),0_4px_12px_-4px_rgba(15,15,15,0.08)]",
  "dark:bg-[#242424] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_1px_2px_rgba(0,0,0,0.4)]",
);

/** The voted upvote button's surface, in the workspace colour: a shaded fill with a lit top edge. */
export const glossyPrimaryClass =
  "border border-primary/60 bg-linear-to-b from-[color-mix(in_oklab,var(--primary),black_4%)] to-[color-mix(in_oklab,var(--primary),black_16%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.18)] transition-[filter]";

/** The round action at the pill's end. */
export const raisedPillActionClass = cn("shrink-0 items-center justify-center rounded-full", glossyPrimaryClass);
