"use client";

import { HeroCta } from "@/components/shared/cta";
import { HeroHighlights } from "@/components/shared/highlights";
import { displayClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

export function UseCasesIndexHeroContent() {
  return (
    <div className="text-left" data-component="UseCasesIndexHeroContent">
      <h1 className={cn(displayClass, "max-w-4xl text-balance text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl")}>
        See how teams actually use Featul
      </h1>

      <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-accent sm:text-lg">
        Practical guides for centralizing feedback, aligning roadmaps, and
        closing the loop with customers.
      </p>

      <HeroCta />
      <HeroHighlights />
    </div>
  );
}
