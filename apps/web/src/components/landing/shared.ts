/** Bricolage Grotesque, condensed and at its display optical size. */
export const displayClass =
  "font-[family-name:var(--font-bricolage)] font-bold [font-variation-settings:'wdth'_85,'opsz'_96]";

/** 1296px content column of the site, with side padding on smaller screens. */
export const columnClass = "relative mx-auto w-full max-w-[1360px] px-5 sm:px-8";

/** Wider column used by the hero card. */
export const wideColumnClass = "relative mx-auto w-full max-w-[1432px] px-3 sm:px-4";

export const yellowButtonClass =
  "inline-flex items-center justify-center gap-2 border-[1.5px] border-[#C69216] bg-[#FFD86B] font-semibold text-[#2A1D00] [box-shadow:#FFFFFFBF_0_1.5px_0_inset,#0000004D_0_2px_3px,#00000080_0_8px_16px_-6px] transition-[filter] hover:brightness-105";

export const focusRingClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

/**
 * The one card style used on every inner page: the cream mat of a framed print with a glossy
 * edge, like the landing page's cards. Add padding and layout at the call site.
 */
export const cardClass =
  "rounded-lg border border-white bg-[linear-gradient(180deg,#FFFFFF_0%,#FBF8F1_38%,#F3EEE2_100%)] text-[#0B1E40] [box-shadow:#FFFFFF_0_2px_0_inset,#E6DCC6_0_-1.5px_0_inset,#DDD3BC_0_0_0_1px,#5C4A2A1F_0_2px_4px_-2px,#5C4A2A38_0_22px_36px_-18px]";

/** Add to `cardClass` when the whole card is a link or button. */
export const cardHoverClass =
  "transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:[box-shadow:#FFFFFF_0_2px_0_inset,#E6DCC6_0_-1.5px_0_inset,#C9BC9F_0_0_0_1px,#5C4A2A1F_0_2px_4px_-2px,#5C4A2A4D_0_26px_40px_-18px] motion-reduce:transform-none";

/** The one table style: wrap a `<table className={tableClass}>` in a div with `tableWrapClass`. */
export const tableWrapClass = `${cardClass} w-full overflow-x-auto`;

export const tableClass =
  "w-full border-collapse text-left text-sm [&_thead_th]:bg-[#E3F0FF] [&_thead_th]:font-semibold [&_thead_th]:text-[#0B1E40] [&_th]:px-5 [&_th]:py-3.5 [&_th]:align-middle [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_tbody_tr]:border-t [&_tbody_tr]:border-border [&_tbody_th]:font-semibold [&_tbody_th]:text-foreground [&_td]:text-muted-foreground";

/** The home hero's frame, 1202px wide. Section tabs step across its five columns. */
export const frameColumnClass = "relative mx-auto w-full max-w-[1234px] px-4";

/** Content column of the home page sections, 1090px wide. */
export const sectionColumnClass = "relative mx-auto w-full max-w-[1154px] px-5 sm:px-8";

/** Left offsets that put a section tab over one of the hero's five columns on large screens. */
export const tabColumnClass = ["", "lg:ml-[20%]", "lg:ml-[40%]", "lg:ml-[60%]", "lg:ml-[80%]"] as const;
