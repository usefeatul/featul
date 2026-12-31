"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { HairlineCrosses, hairline } from "./hairline";
import { PageStack } from "./print";
import { Sand } from "./sand";
import { columnClass, displayClass } from "./shared";
import { sectionForPath, tones, type ToneName } from "./tones";

export type PageHeroProps = {
  title?: ReactNode;
  description?: ReactNode;
  /** Small line above the title, such as a breadcrumb or category. */
  eyebrow?: ReactNode;
  /** Anything above the eyebrow, such as a back link or a date. */
  meta?: ReactNode;
  /** Actions or a product image, under the copy. */
  children?: ReactNode;
  /** Colour of the folder. Defaults to the colour of the current section of the site. */
  tone?: ToneName;
  /** Text on the folder tab. Defaults to the name of the current section. */
  label?: ReactNode;
  align?: "left" | "center";
  className?: string;
};

/**
 * The top of every inner page, drawn like the landing hero: a square panel in a hairline frame,
 * the section's name on the one open tab above it, and sheets of colour peeking out underneath.
 */
export function PageHero({
  title,
  description,
  eyebrow,
  meta,
  children,
  tone,
  label,
  align = "left",
  className,
}: PageHeroProps) {
  const section = sectionForPath(usePathname());
  const colors = tones[tone ?? section.tone];
  const center = align === "center";

  return (
    <section data-component="PageHero" className={cn("relative bg-[#0B1E40] pb-20 pt-3 sm:pt-4", className)}>
      <Sand grain="dark" dunes="top" tone="#1A386A" size="max(100%, 1440px) 100%" />

      <div className={columnClass}>
        <div className="relative">
          <div className={cn("flex h-12 border-x border-t md:h-16", hairline)}>
            <div
              className="relative flex min-w-0 items-center px-5 md:min-w-[20%] md:px-6"
              style={{ backgroundColor: colors.panel, color: colors.ink }}
            >
              <Sand grain={colors.grain} />
              <span className="relative truncate text-[15px] font-semibold md:text-base">{label ?? section.label}</span>
            </div>
            <div className={cn("grow border-l", hairline)} />
          </div>

          <div
            className={cn("relative overflow-clip border-x border-t", hairline)}
            style={
              {
                backgroundColor: colors.panel,
                color: colors.ink,
                // Theme colours follow the panel, so any text or button placed inside stays readable.
                "--foreground": colors.ink,
                "--accent": colors.sub,
                "--muted-foreground": colors.sub,
                "--primary": colors.ink,
                "--primary-foreground": colors.tab === "blue" ? colors.panel : "#ffffff",
                "--border": colors.line,
              } as CSSProperties
            }
          >
            <Sand grain={colors.grain} dunes="panel" tone={colors.dune} />
            <div className={cn("relative flex flex-col gap-4 px-6 py-10 sm:px-12 sm:py-14", center && "items-center text-center")}>
              {meta ? <div className="text-sm [&_*]:text-current">{meta}</div> : null}
              {eyebrow ? <div className="text-sm font-semibold [&_*]:text-current">{eyebrow}</div> : null}
              {title ? (
                <h1 className={cn(displayClass, "max-w-4xl text-balance text-4xl leading-[1.02] tracking-[-0.025em] sm:text-5xl lg:text-6xl")}>
                  {title}
                </h1>
              ) : null}
              {description ? (
                <div
                  className="max-w-2xl text-pretty text-base leading-7 sm:text-lg [&_*]:text-current"
                  style={{ color: colors.sub }}
                >
                  {description}
                </div>
              ) : null}
              {children}
            </div>
          </div>

          <HairlineCrosses />
        </div>

        <PageStack />
      </div>
    </section>
  );
}
