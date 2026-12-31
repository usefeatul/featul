import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { landingWorks } from "@/data/landing";
import { focusRingClass, sectionColumnClass } from "./shared";

/** Imports read as imports, so nobody thinks Featul runs on top of Canny or Nolt. */
const chipLabel: Partial<Record<(typeof landingWorks.items)[number]["slug"], string>> = {
  canny: "Canny import",
  nolt: "Nolt import",
};

const chipClass =
  "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-[15px] font-medium transition-colors";

/** A row of glass chips on the navy under the hero. */
export function LandingWorks() {
  const { mcp } = landingWorks;

  return (
    <section className="relative pb-28 pt-12 sm:pt-14">
      <div className={cn(sectionColumnClass, "flex flex-col items-center gap-4 md:flex-row md:flex-wrap md:justify-center md:gap-3")}>
        <h2 className="font-[family-name:var(--font-geist-mono)] text-[13px] uppercase tracking-[0.08em] text-[#8FA6CC] md:mr-3">
          Works with
        </h2>
        <ul className="flex flex-wrap justify-center gap-2 md:gap-3">
          {landingWorks.items.map((item) => (
            <li key={item.slug}>
              <Link
                href={item.href}
                title={item.description}
                className={cn(
                  chipClass,
                  "bg-white/6 text-white [box-shadow:#FFFFFF24_0_0_0_1px_inset] hover:bg-white/12",
                  focusRingClass,
                )}
              >
                {chipLabel[item.slug] ?? item.name}
              </Link>
            </li>
          ))}
          <li id="claude" className="scroll-mt-24">
            <Link
              href={mcp.href}
              title={mcp.title}
              className={cn(
                chipClass,
                "bg-[#FFD86B1A] text-[#FFD86B] [box-shadow:#FFD86B59_0_0_0_1px_inset] hover:bg-[#FFD86B29]",
                focusRingClass,
              )}
            >
              Claude and Cursor
              <span className="font-[family-name:var(--font-geist-mono)] text-xs text-[#FFD86BB3]">MCP</span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
