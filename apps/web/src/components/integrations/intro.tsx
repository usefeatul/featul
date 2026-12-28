"use client";

import { HeroCta } from "@/components/shared/cta";
import { HeroHighlights } from "@/components/shared/highlights";
import { displayClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

export function IntegrationsIndexHeroContent() {
  return (
    <div className="text-left" data-component="IntegrationsIndexHeroContent">
      <h1 className={cn(displayClass, "max-w-4xl text-balance text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl")}>
        Connect Featul with the tools you already use
      </h1>

      <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-accent sm:text-lg">
        Slack, Discord, Notra, and more. Keep feedback flowing where your team
        already works, without switching tabs.
      </p>

      <HeroCta />
      <HeroHighlights />
    </div>
  );
}
