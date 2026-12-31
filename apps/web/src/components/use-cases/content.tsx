"use client";

import Link from "next/link";
import { HeroHighlights } from "@/components/shared/highlights";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { displayClass } from "@/components/landing/shared";
import {
  heroPrimaryCtaClass,
  heroSecondaryCtaClass,
} from "@/components/shared/cta";

import { AUTH_SIGN_IN_URL } from "@/config/auth";

const heroButtonClassName =
  "h-12 min-h-[48px] w-full min-w-[40px] sm:w-auto";

export function UseCaseHeroContent({
  title,
  description,
  badge,
}: {
  title: string;
  description?: string;
  badge?: string;
}) {
  return (
    <div className="text-left" data-component="UseCaseHeroContent">
      {badge ? (
        <p className="mb-3 text-sm font-semibold text-foreground">{badge}</p>
      ) : null}

      <h1 className={cn(displayClass, "max-w-4xl text-balance text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl")}>
        {title}
      </h1>

      {description ? (
        <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-accent sm:text-lg">
          {description}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col items-stretch justify-start gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
        <Button
          asChild
          size="lg"
          variant="default"
          className={cn(heroButtonClassName, heroPrimaryCtaClass, "rounded-[10px]")}
        >
          <Link
            href={AUTH_SIGN_IN_URL}
            data-sln-event="cta: use case try featul clicked"
            className="font-heading"
          >
            Try Featul free
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="nav"
          className={cn(heroButtonClassName, heroSecondaryCtaClass, "rounded-[10px]")}
        >
          <Link href="/use-cases" className="font-heading">
            All use cases
          </Link>
        </Button>
      </div>

      <HeroHighlights />
    </div>
  );
}
