export const sidebarRowClassName =
  "control-radius group relative flex min-w-0 w-full items-center gap-2 rounded-[9px]! px-2 py-1.5 text-xs md:text-sm";

/** A plain full-width row on the desktop sidebar: no fill until hovered or open. */
export const sidebarChipClassName =
  "h-[30px] gap-2 px-2.5 py-0 text-[13px] font-medium md:text-[13px] transition-colors hover:bg-black/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/[0.05]";

/** Only the open page gets a fill. */
export const sidebarChipActiveClassName =
  "bg-black/[0.045] hover:bg-black/[0.045] dark:bg-white/[0.055] dark:hover:bg-white/[0.055]";

/** A sidebar row that does something instead of opening a page: search, alerts, the account. */
export const sidebarActionRowClassName = `${sidebarRowClassName} ${sidebarChipClassName} cursor-pointer text-left text-foreground`;

/** The same row on the collapsed icon rail. */
export const sidebarRailRowClassName = "mx-auto size-9 w-9 flex-none justify-center gap-0 px-0 py-0";

export const sidebarRowIconClassName = "size-4 shrink-0 text-neutral-600 dark:text-neutral-300";

export const sidebarHeaderActionClassName =
  "control-radius flex size-8 shrink-0 items-center justify-center rounded-[9px]! bg-transparent text-muted-foreground transition-colors hover:bg-transparent hover:text-primary dark:bg-transparent dark:text-muted-foreground dark:hover:bg-transparent dark:hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const sidebarLeadSlotClassName =
  "relative z-[1] flex size-5 shrink-0 items-center justify-center";

export const sidebarSectionLabelClassName =
  "flex min-h-[22px] items-center gap-2 pl-2.5 pr-2 text-xs font-medium text-accent";

export const sidebarSearchBackgroundClassName =
  "bg-sidebar-accent hover:bg-sidebar-accent dark:bg-input dark:hover:bg-muted";

export const sidebarSearchClassName =
  "mt-3 h-9 w-full justify-start gap-2 rounded-lg border border-border/60 px-3 text-sm text-foreground shadow-none ring-0 before:hidden dark:border-white/10 [&>svg]:size-5 [&>svg]:shrink-0 [&_svg]:text-neutral-600 dark:[&_svg]:text-neutral-300 [&_kbd]:h-5 [&_kbd]:min-w-5 [&_kbd]:rounded-lg [&_kbd]:border-0 [&_kbd]:bg-muted [&_kbd]:px-1 [&_kbd]:text-muted-foreground [&_kbd]:shadow-none dark:[&_kbd]:bg-black/30 " + sidebarSearchBackgroundClassName;
