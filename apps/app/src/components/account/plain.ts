import { cn } from "@featul/ui/lib/utils";

/**
 * A text field in the settings window: the same 30px, hairline-bordered shape as
 * the window's buttons (globals.css), so a field and a button sit level in a row.
 * Use it with `<Input variant="plain" />`.
 */
export const plainFieldClass = cn(
  "h-[30px] rounded-[8px] border border-solid border-[#e9e9e7] bg-white px-2.5 py-0 text-[13px] text-[#37352f] md:text-[13px]",
  "focus-visible:border-[#2383e2]/60 focus-visible:ring-[3px] focus-visible:ring-[#2383e2]/15",
  "dark:border-white/[0.08] dark:bg-white/[0.055] dark:text-[#e6e6e6]",
);
