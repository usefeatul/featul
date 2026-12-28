export const sidebarRowClassName =
  "control-radius group relative flex min-w-0 w-full items-center gap-2 rounded-[9px]! px-2 py-1.5 text-xs md:text-sm";

/** A row that is only as wide as its words, on the desktop sidebar. */
export const sidebarChipClassName =
  "w-fit max-w-full h-[30px] gap-2 px-2.5 py-0 text-[13px] font-medium md:text-[13px] bg-black/[0.04] transition-colors hover:bg-black/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-white/[0.04] dark:hover:bg-white/[0.08]";

export const sidebarChipActiveClassName =
  "bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.07)] hover:bg-white dark:bg-white/[0.12] dark:shadow-none dark:hover:bg-white/[0.12]";

export const sidebarHeaderActionClassName =
  "control-radius flex size-8 shrink-0 items-center justify-center rounded-[9px]! bg-transparent text-muted-foreground transition-colors hover:bg-transparent hover:text-primary dark:bg-transparent dark:text-muted-foreground dark:hover:bg-transparent dark:hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const sidebarLeadSlotClassName =
  "relative z-[1] flex size-5 shrink-0 items-center justify-center";

export const sidebarSectionLabelClassName =
  "flex min-h-[22px] items-center gap-2 pl-5 pr-2 text-xs font-medium text-accent";

export const sidebarSearchBackgroundClassName =
  "bg-sidebar-accent hover:bg-sidebar-accent dark:bg-input dark:hover:bg-muted";

export const sidebarSearchClassName =
  "mt-3 h-9 w-full justify-start gap-2 rounded-lg border border-border/60 px-3 text-sm text-foreground shadow-none ring-0 before:hidden dark:border-white/10 [&>svg]:size-5 [&>svg]:shrink-0 [&_svg]:text-neutral-600 dark:[&_svg]:text-neutral-300 [&_kbd]:h-5 [&_kbd]:min-w-5 [&_kbd]:rounded-lg [&_kbd]:border-0 [&_kbd]:bg-muted [&_kbd]:px-1 [&_kbd]:text-muted-foreground [&_kbd]:shadow-none dark:[&_kbd]:bg-black/30 " + sidebarSearchBackgroundClassName;
