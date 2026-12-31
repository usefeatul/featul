"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import { cn } from "@featul/ui/lib/utils";
import { Sand } from "@/components/brand/sand";
import { SquareTab } from "@/components/brand/square-tab";
import { TONES as BRAND_TONES } from "@/components/brand/tones";
import { X } from "@/components/global/icons";
import { ActionTooltip } from "@/components/global/ActionTooltip";

// The website's heading face. Not preloaded, as the cards can be dismissed.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
  preload: false,
});

/** The website's colourways for the two kinds of card. They look the same in light and dark mode. */
const TONES = { blue: BRAND_TONES.blue, lilac: BRAND_TONES.lilac };

const buttonClass =
  "flex h-9 w-full cursor-pointer items-center justify-center rounded-[10px] text-[13px] font-semibold transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transform-none";

/** The button on each card: white on the blue sheet, navy on the pale one. */
export const cardActionClass = {
  blue: cn(buttonClass, "bg-white text-[#0E1726]"),
  lilac: cn(buttonClass, "bg-[#0B1E40] text-white"),
};

export type StackCard = {
  id: string;
  /** The word on the card's tab. */
  label: string;
  tone: keyof typeof TONES;
  title: string;
  description: string;
  action: ReactNode;
  dismiss: () => void;
};

const CARD_HEIGHT = 130;
const TAB_HEIGHT = 30;
/** How much of each sheet shows above the one in front. */
const PEEK = 24;
/** How much narrower each sheet is than the one in front, per side. */
const INSET = 7;
/** Tab positions from front to back, far enough apart that each tab stays visible. */
const TAB_LEFT = [16, 88, 156];

export default function Stack({ cards }: { cards: StackCard[] }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  // Cards the reader has brought forward, most recent first.
  const [picked, setPicked] = useState<string[]>([]);

  const chosen = picked.flatMap((id) => cards.filter((card) => card.id === id));
  const ordered = [...chosen, ...cards.filter((card) => !picked.includes(card.id))];
  const front = ordered[0];

  // Keep keyboard focus on the close button of whichever card is now in front.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    closeRef.current?.focus();
  }, [front?.id]);

  if (!front) return null;
  const layers = ordered.length - 1;

  const dismiss = () => {
    if (document.activeElement === closeRef.current) {
      // Return focus to navigation when the stack is about to be empty.
      if (layers === 0) closeRef.current?.closest("nav")?.querySelector<HTMLAnchorElement>("a[href]")?.focus();
      else refocus.current = true;
    }
    front.dismiss();
  };

  return (
    <section aria-label="Workspace tips" className="shrink-0 px-3 pt-3">
      <div className="relative" style={{ height: TAB_HEIGHT + layers * PEEK + CARD_HEIGHT }}>
        {/* Rendered in a stable order, so a sheet slides to its new place rather than remounting. */}
        {cards.map((card) => {
          const depth = ordered.indexOf(card);
          const isFront = depth === 0;
          const tone = TONES[card.tone];
          const bringForward = isFront
            ? undefined
            : () => setPicked([card.id, ...ordered.map((item) => item.id).filter((id) => id !== card.id)]);

          return (
            <article
              key={card.id}
              aria-labelledby={isFront ? titleId : undefined}
              onClick={bringForward}
              className={cn(
                "absolute bottom-0 transition-all duration-200 ease-out motion-reduce:transition-none",
                !isFront && "cursor-pointer",
              )}
              style={{
                left: depth * INSET,
                right: depth * INSET,
                height: CARD_HEIGHT + depth * PEEK,
                zIndex: cards.length - depth,
                color: tone.ink,
              }}
            >
              <button
                type="button"
                aria-label={`Show the ${card.label} tip`}
                aria-current={isFront || undefined}
                className="absolute z-10 rounded-t-md transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-current motion-reduce:transition-none"
                // The tab's feet meet the card's top border 5.5px below its top edge.
                style={{ top: 5.5 - TAB_HEIGHT, left: (TAB_LEFT[depth] ?? 0) - depth * INSET }}
              >
                <SquareTab tone={tone} size="sm">
                  {card.label}
                </SquareTab>
              </button>

              <div
                className="relative h-full border-[1.5px]"
                style={{
                  backgroundColor: tone.fill,
                  borderColor: tone.line,
                  boxShadow: `inset 0 1.5px 0 rgba(255,255,255,${tone.shine}), 0 -5px 14px rgba(0,0,0,0.22)`,
                }}
              >
                <Sand grain={tone.grain} dunes="card" tone={tone.dune} />
                {isFront ? (
                  <div className="relative flex h-full flex-col px-3.5 py-3">
                    <p
                      id={titleId}
                      className={cn(
                        bricolage.className,
                        "truncate pr-6 text-[21px] font-bold leading-6 [font-variation-settings:'wdth'_85,'opsz'_96]",
                      )}
                    >
                      {card.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: tone.sub }}>
                      {card.description}
                    </p>
                    <div className="mt-auto">{card.action}</div>
                    <ActionTooltip label="Hide for three days">
                      <button
                        ref={closeRef}
                        type="button"
                        onClick={dismiss}
                        aria-label={`Hide ${card.title} card for three days`}
                        className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-current"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </ActionTooltip>
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
