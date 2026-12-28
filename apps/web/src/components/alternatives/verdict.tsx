import { columnClass } from "@/components/landing/shared";
import { Promotion } from "@/components/shared/promotion";
import Link from "next/link";
import type { Alternative } from "@/config/alternatives";
import { cn } from "@featul/ui/lib/utils";

type VerdictProps = {
  alt: Alternative;
};

export default function Verdict({ alt }: VerdictProps) {
  // Lowercase only an ordinary first word, so "EU", "GDPR" and product names keep their capitals.
  const topWin =
    alt.victoryPoints?.[0]?.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase()) ||
    "privacy-first EU hosting";

  return (
    <div data-component="AlternativeVerdict" className={cn(columnClass, "pb-24 pt-16 sm:pb-28 sm:pt-20")}>
      <Promotion
        eyebrow={
          // Smaller on phones so long competitor names fit on the folder tab.
          <span className="text-[13px] sm:text-base">
            The clear {alt.name} alternative
          </span>
        }
        title={`Switch from ${alt.name} to Featul. Keep the workflow, gain ${topWin}.`}
        description="Boards, roadmaps, and changelogs in one place. Set up in minutes."
        label="Try Featul free"
        action={
          alt.website ? (
            <>
              Still evaluating?{" "}
              <Link
                href={alt.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-2 hover:text-primary"
              >
                Visit {alt.name}
              </Link>
            </>
          ) : undefined
        }
      />
    </div>
  );
}
