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

/** The one card style used on every inner page. Add padding and layout at the call site. */
export const cardClass =
  "rounded-2xl border border-border bg-card text-card-foreground [box-shadow:#0B1E400D_0_2px_6px,#0B1E4014_0_12px_28px_-18px]";

/** Add to `cardClass` when the whole card is a link or button. */
export const cardHoverClass =
  "transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:[box-shadow:#0B1E4026_0_16px_34px_-14px] motion-reduce:transform-none";

/** The one table style: wrap a `<table className={tableClass}>` in a div with `tableWrapClass`. */
export const tableWrapClass = `${cardClass} w-full overflow-x-auto`;

export const tableClass =
  "w-full border-collapse text-left text-sm [&_thead_th]:bg-[#E3F0FF] [&_thead_th]:font-semibold [&_thead_th]:text-[#0B1E40] [&_th]:px-5 [&_th]:py-3.5 [&_th]:align-middle [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_tbody_tr]:border-t [&_tbody_tr]:border-border [&_tbody_th]:font-semibold [&_tbody_th]:text-foreground [&_td]:text-muted-foreground";
