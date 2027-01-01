import type { RoadmapStatus } from "@/lib/roadmap";

/**
 * The colours of the request page, taken from the Paper mock (Notion's palette).
 * Each light value has a dark mode partner.
 */
export const notion = {
  font: "font-[family-name:var(--font-inter),Inter,system-ui,sans-serif]",
  text: "text-[#37352F] dark:text-[#D4D4D4]",
  label: "text-[#787774] dark:text-[#9B9B9B]",
  icon: "text-[#9B9A97] dark:text-[#7F7F7F]",
  faint: "text-[#9B9A97] dark:text-[#7F7F7F]",
  placeholder: "text-[#C7C6C4] dark:text-[#5A5A5A]",
  divider: "border-[#E9E9E7] dark:border-white/[0.09]",
  hover: "hover:bg-[#37352F]/[0.06] dark:hover:bg-white/[0.055]",
  link: "underline decoration-[#D3D1CB] decoration-1 underline-offset-[3px] hover:decoration-[#9B9A97] dark:decoration-white/25",
} as const;

export type NotionColor = "gray" | "brown" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "red";

/** Background, text and dot for a select chip in each Notion colour. */
export const notionChip: Record<NotionColor, { chip: string; dot: string }> = {
  gray: { chip: "bg-[#E3E2E0] text-[#32302C] dark:bg-[#373737] dark:text-[#D4D4D4]", dot: "bg-[#91918E]" },
  brown: { chip: "bg-[#EEE0DA] text-[#442A1E] dark:bg-[#4A3228] dark:text-[#E6D5CC]", dot: "bg-[#A27763]" },
  orange: { chip: "bg-[#FADEC9] text-[#49290E] dark:bg-[#5C3B23] dark:text-[#F3D8C2]", dot: "bg-[#D9730D]" },
  yellow: { chip: "bg-[#FBF3DB] text-[#89632A] dark:bg-[#564328] dark:text-[#F1E1B4]", dot: "bg-[#C39116]" },
  green: { chip: "bg-[#DBEDDB] text-[#1C3829] dark:bg-[#243D30] dark:text-[#C9E3D3]", dot: "bg-[#6C9B7D]" },
  blue: { chip: "bg-[#D3E5EF] text-[#183347] dark:bg-[#143A4E] dark:text-[#C2DDF0]", dot: "bg-[#5B97BD]" },
  purple: { chip: "bg-[#E8DEEE] text-[#412454] dark:bg-[#3C2D49] dark:text-[#E2D3F0]", dot: "bg-[#9A6DD7]" },
  pink: { chip: "bg-[#F5E0E9] text-[#4C2337] dark:bg-[#4E2C3C] dark:text-[#F2D3E2]", dot: "bg-[#D15796]" },
  red: { chip: "bg-[#FFE2DD] text-[#5D1715] dark:bg-[#522E2A] dark:text-[#F6D3CF]", dot: "bg-[#E16F64]" },
};

/** Icon colour for each Notion colour, the same hue as the chip's dot. */
export const notionIcon: Record<NotionColor, string> = {
  gray: "text-[#91918E]",
  brown: "text-[#A27763]",
  orange: "text-[#D9730D]",
  yellow: "text-[#C39116]",
  green: "text-[#6C9B7D]",
  blue: "text-[#5B97BD]",
  purple: "text-[#9A6DD7]",
  pink: "text-[#D15796]",
  red: "text-[#E16F64]",
};

/** Flags keep one colour in the properties and the activity. */
export const FLAG_COLOR = { pinned: "blue", featured: "yellow", locked: "gray" } as const satisfies Record<string, NotionColor>;

/** The FLAG_COLOR name for each request flag field. */
export const FLAG_KIND = { isPinned: "pinned", isFeatured: "featured", isLocked: "locked" } as const;

/** Each status keeps one Notion colour, close to its icon. */
export const STATUS_COLOR: Record<RoadmapStatus, NotionColor> = {
  pending: "gray",
  review: "blue",
  planned: "purple",
  progress: "yellow",
  completed: "green",
  closed: "red",
};

const TAG_COLORS: NotionColor[] = ["blue", "purple", "green", "orange", "pink", "yellow", "brown", "red", "gray"];

/** A tag keeps the same colour wherever it shows. */
export function tagColor(key: string): NotionColor {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TAG_COLORS[hash % TAG_COLORS.length] ?? "gray";
}

/**
 * The side peek, docked to the right. Its divider is drawn as its own line so
 * that it can fade out at both ends.
 */
/** A list row's button, shown on hover. In the bordered buttons' colours so it stands clear of the row. */
export const rowButtonClass =
  "relative z-10 ml-auto hidden h-[22px] shrink-0 cursor-pointer items-center gap-1 rounded-[5px] border border-(--button-edge) bg-(--button-fill) px-1.5 text-[11px] font-semibold tracking-[0.04em] uppercase shadow-(--button-light) focus-visible:flex hover:bg-(--button-hover)";

export const peekPanelClass = [
  "fixed bottom-0 right-0 z-40 m-0 flex h-(--workspace-frame-height) w-(--peek-width) flex-col bg-background max-lg:w-full",
  "before:pointer-events-none before:absolute before:bottom-0 before:left-0 before:top-0 before:z-50 before:w-px",
  "[--peek-line:#E0E0DD] dark:[--peek-line:rgba(255,255,255,0.12)] before:bg-[linear-gradient(to_bottom,transparent,var(--peek-line)_48px,var(--peek-line)_calc(100%-48px),transparent)]",
  "shadow-[-12px_0_32px_rgba(15,15,15,0.06)] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.35)]",
].join(" ");

/** The row the side peek is showing. */
export const peekedRowClass =
  "rounded-[5px] bg-[#2383E2]/[0.04] outline-2 -outline-offset-2 outline-[#2383E2]/60 dark:bg-[#2383E2]/[0.06] dark:outline-[#2383E2]/65";

/** What sits inside the side peek, filling it. */
export const peekBodyClass = "flex min-h-0 flex-1 flex-col";

/** "December 17, 2026", in UTC so the server and the browser agree. */
export const longDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
