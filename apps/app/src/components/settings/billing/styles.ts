// Overrides the shared modal shell (both themes) with a taller, softer surface and
// an inner highlight ring drawn by ::after.
export const plansDialogSurfaceClass = [
  "rounded-[1rem] border-border/80 dark:border-border/80 supports-[corner-shape:squircle]:rounded-[1.5rem]",
  "from-background to-[color-mix(in_oklab,var(--background),var(--muted)_25%)] dark:from-[color-mix(in_oklab,var(--background),var(--muted)_30%)] dark:to-background",
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_1px_2px_rgb(0_0_0/0.06),0_24px_80px_-24px_rgb(0_0_0/0.35)]",
  "dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_2px_rgb(0_0_0/0.4),0_24px_80px_-24px_rgb(0_0_0/0.5)]",
  "after:pointer-events-none after:absolute after:inset-px after:z-1 after:rounded-[inherit] after:content-[''] supports-[corner-shape:squircle]:after:[corner-shape:squircle]",
  "after:shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.04)] dark:after:shadow-[inset_0_1px_0_rgb(255_255_255/0.04),inset_0_-1px_0_rgb(0_0_0/0.2)]",
  "[&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5",
].join(" ");
