"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { FolderTab } from "./folder-tab";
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

/** The top of every inner page: a coloured folder on the navy sand, like the landing hero. */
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
    <section data-component="PageHero" className={cn("relative bg-[#0B1E40] pb-24 pt-3", className)}>
      <Sand grain="dark" dunes="top" tone="#1A386A" size="max(100%, 1440px) 100%" />

      <div className={columnClass}>
        <div className="relative z-10 -mb-1 ml-5 flex sm:ml-8">
          <FolderTab color={colors.tab} className="relative pb-1">
            <span className="relative text-base font-semibold" style={{ color: colors.ink }}>
              {label ?? section.label}
            </span>
          </FolderTab>
        </div>

        <div
          className="relative overflow-clip rounded-[28px] border-[1.5px] [box-shadow:#FFFFFF38_0_0_0_1.5px_inset,#030A1C73_0_24px_60px]"
          style={
            {
              borderColor: colors.line,
              backgroundColor: colors.panel,
              color: colors.ink,
              // Theme colours follow the folder, so any text or button placed inside stays readable.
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
              <h1 className={cn(displayClass, "max-w-4xl text-balance text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl")}>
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
      </div>
    </section>
  );
}
