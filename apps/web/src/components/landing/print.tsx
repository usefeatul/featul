import type { CSSProperties, ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Sand } from "./sand";
import { tones, type ToneName } from "./tones";

/** The cream mat of a framed print, with a glossy edge. `ring` and `drop` tint it to the section. */
export function printStyle(ring: string, drop: string): CSSProperties {
  return {
    backgroundImage: "linear-gradient(180deg, #FFFFFF 0%, #FBF8F1 38%, #F3EEE2 100%)",
    boxShadow: `#FFFFFF 0 2px 0 inset, #E6DCC6 0 -1.5px 0 inset, ${ring} 0 0 0 1px, ${drop} 0 22px 36px -18px, ${drop} 0 2px 4px -2px`,
  };
}

export const printClass = "relative rounded-lg border border-white";

/** The coloured print inside a mat: a grainy plate that holds a scene or a price. */
export function Plate({
  tone,
  className,
  children,
}: {
  tone: Exclude<ToneName, "blue">;
  className?: string;
  children: ReactNode;
}) {
  const colors = tones[tone];
  return (
    <div
      className={cn("relative rounded-[4px]", className)}
      style={{ backgroundColor: colors.panel, boxShadow: `#FFFFFFA6 0 1.5px 0 inset, ${colors.line} 0 0 0 1px inset` }}
    >
      <Sand grain="light" />
      {children}
    </div>
  );
}

/**
 * Sheets of the next sections peeking out from under a card, each a little narrower.
 * Square, like the hero frame they sit under.
 */
export function PageStack({ className }: { className?: string }) {
  const sheets = [
    { tone: tones.apricot, width: "97.34%" },
    { tone: tones.mint, width: "94.68%" },
    { tone: tones.lilac, width: "92.01%" },
    { tone: tones.yellow, width: "89.35%" },
  ];

  return (
    <div aria-hidden className={cn("relative flex flex-col items-center", className)}>
      {sheets.map((sheet, index) => (
        <div
          key={sheet.tone.panel}
          className="relative h-3.5 border-x-[1.5px] border-b-[1.5px]"
          style={{
            width: sheet.width,
            backgroundColor: sheet.tone.panel,
            borderColor: sheet.tone.line,
            boxShadow:
              index === sheets.length - 1
                ? "#05193C40 0 5px 6px -5px inset, #030A1C80 0 18px 28px -14px"
                : "#05193C40 0 5px 6px -5px inset",
          }}
        />
      ))}
    </div>
  );
}
