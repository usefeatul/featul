import type { ReactNode } from "react";
import { displayClass } from "@/components/landing/shared";
import { HeroCta } from "@/components/shared/cta";
import { cn } from "@featul/ui/lib/utils";

/** Centered headline, lead and buttons inside the folder header. */
export function HeroCopy({
  title,
  description,
  dataComponent,
}: {
  title: ReactNode;
  description: ReactNode;
  dataComponent: string;
}) {
  return (
    <div
      className="flex flex-col items-center gap-5 text-center"
      data-component={dataComponent}
    >
      <h1
        className={cn(
          displayClass,
          "max-w-4xl text-balance text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl",
        )}
      >
        {title}
      </h1>
      <p className="max-w-2xl text-pretty text-base leading-7 text-accent sm:text-lg">
        {description}
      </p>
      <HeroCta centered className="mt-1 w-full sm:mt-2" />
    </div>
  );
}

export function AlternativeHeroContent({
  name,
  description,
  heroTitle,
  heroKicker,
}: {
  name: string;
  description?: string;
  heroTitle?: string;
  heroKicker?: string;
}) {
  return (
    <HeroCopy
      dataComponent="AlternativeHeroContent"
      title={
        <>
          {heroTitle ?? `Best ${name} alternative`}
          <span className="block text-accent">
            {heroKicker ?? `Featul vs ${name}`}
          </span>
        </>
      }
      description={
        description ??
        `Compare ${name} and Featul: customer feedback, roadmaps, and changelogs in one workspace.`
      }
    />
  );
}
