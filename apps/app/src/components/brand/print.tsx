import { cn } from "@featul/ui/lib/utils";
import { TONES } from "./tones";

/**
 * Sheets of colour peeking out from under a square panel, each a little narrower, like the
 * website's hero and closing card.
 */
export function PageStack({ className }: { className?: string }) {
  const sheets = [
    { tone: TONES.apricot, width: "97.34%" },
    { tone: TONES.mint, width: "94.68%" },
    { tone: TONES.lilac, width: "92.01%" },
    { tone: TONES.yellow, width: "89.35%" },
  ];

  return (
    <div aria-hidden className={cn("relative flex shrink-0 flex-col items-center", className)}>
      {sheets.map((sheet, index) => (
        <div
          key={sheet.tone.fill}
          className="relative h-3.5 border-x-[1.5px] border-b-[1.5px]"
          style={{
            width: sheet.width,
            backgroundColor: sheet.tone.fill,
            borderColor: sheet.tone.line,
            boxShadow:
              index === sheets.length - 1
                ? "#05193C40 0 5px 6px -5px inset, #030A1C59 0 18px 28px -14px"
                : "#05193C40 0 5px 6px -5px inset",
          }}
        />
      ))}
    </div>
  );
}
