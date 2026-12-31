import { cn } from "@featul/ui/lib/utils";

/** The thin white lines that frame the heroes on the navy sand. */
export const hairline = "border-white/18";

/** A `+` where two hairlines cross. */
export function Cross({ className }: { className: string }) {
  return (
    <svg aria-hidden className={cn("pointer-events-none absolute z-10 hidden md:block", className)} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 0v16M0 8h16" stroke="#FFFFFF8C" />
    </svg>
  );
}

/**
 * Marks at the corners of a hairline frame whose tab row is 64px tall. Place inside the frame's
 * `relative` wrapper.
 */
export function HairlineCrosses() {
  return (
    <>
      <Cross className="-left-2 -top-2" />
      <Cross className="-right-2 -top-2" />
      <Cross className="-left-2 top-14" />
      <Cross className="-right-2 top-14" />
      <Cross className="-bottom-2 -left-2" />
      <Cross className="-bottom-2 -right-2" />
    </>
  );
}
