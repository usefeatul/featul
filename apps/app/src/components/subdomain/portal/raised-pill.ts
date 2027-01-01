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

/** The round action at the pill's end, in the workspace colour. */
export const raisedPillActionClass =
  "shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]";
