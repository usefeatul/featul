"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { HeroHighlights } from "@/components/shared/highlights";
import { Button } from "@featul/ui/components/button";
import { LinkIcon } from "@featul/ui/icons/link";
import { cn } from "@featul/ui/lib/utils";
import { displayClass } from "@/components/landing/shared";
import {
  heroPrimaryCtaClass,
  heroSecondaryCtaClass,
} from "@/components/shared/cta";

import { AUTH_SIGN_IN_URL } from "@/config/auth";

const heroButtonClassName =
  "h-12 min-h-[48px] w-full min-w-[40px] sm:w-auto";

const iconTileClass =
  "flex size-16 shrink-0 items-center justify-center rounded-[4px] bg-white [box-shadow:#FFFFFF_0_1.5px_0_inset,#05193C29_0_0_0_1px,#05193C40_0_2px_6px,#05193C40_0_14px_30px_-12px] sm:size-[4.5rem]";

type IconProps = { className?: string; size?: number };

export function IntegrationHeroContent({
  name,
  description,
  website,
  Icon,
}: {
  name: string;
  description?: string;
  website?: string;
  Icon: ComponentType<IconProps>;
}) {
  return (
    <div className="text-left" data-component="IntegrationHeroContent">
      <h1 className={cn(displayClass, "max-w-4xl tracking-[-0.02em]")}>
        <span className="block text-balance text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
          Featul + {name}
        </span>

        <span className="mt-5 flex items-center gap-4">
          {website ? (
            <Link
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(iconTileClass, "transition-transform hover:-translate-y-0.5 motion-reduce:transform-none")}
              aria-label={`Visit ${name} website`}
            >
              <Icon className="size-8 text-[#0B1E40] sm:size-9" />
            </Link>
          ) : (
            <span className={iconTileClass}>
              <Icon className="size-8 text-[#0B1E40] sm:size-9" />
            </span>
          )}

          <span className="text-2xl leading-tight sm:text-3xl lg:text-4xl">
            {name} integration
          </span>
        </span>
      </h1>

      <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-accent sm:text-lg">
        {description ??
          `Connect Featul with ${name} to keep feedback, roadmaps, and updates in sync.`}
      </p>

      <div className="mt-6 flex flex-col items-stretch justify-start gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
        <Button
          asChild
          size="lg"
          variant="default"
          className={cn(heroButtonClassName, heroPrimaryCtaClass, "rounded-[10px]")}
        >
          <Link
            href={AUTH_SIGN_IN_URL}
            data-sln-event="cta: integration connect clicked"
            className="font-heading"
          >
            Connect {name}
          </Link>
        </Button>

        {website ? (
          <Button
            asChild
            size="lg"
            variant="nav"
            className={cn(heroButtonClassName, heroSecondaryCtaClass, "rounded-[10px]")}
          >
            <Link
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${name} website`}
              data-sln-event="cta: visit integration website clicked"
              className="font-heading"
            >
              Visit {name}
              <LinkIcon aria-hidden className="size-4" />
            </Link>
          </Button>
        ) : null}
      </div>

      <HeroHighlights />
    </div>
  );
}
