import { CardGrid, cellBodyClass, cellClass } from "@/components/landing/card-grid";
import Link from "next/link";
import { FolderSection } from "@/components/landing/folder-section";
import {
  ALTERNATIVES_UPDATED_LABEL,
  type Alternative,
} from "@/config/alternatives";
import { getAltDescription } from "@/types/descriptions";
import { AlternativeIcon } from "@featul/ui/icons/alternative";
import { FeatulLogoIcon } from "@featul/ui/icons/featul-logo";
import { cn } from "@featul/ui/lib/utils";

import { AUTH_SIGN_IN_URL } from "@/config/auth";
import { SectionHeading } from "./section";

const headerClass = "flex min-h-10 items-center justify-between gap-3";
const titleClass = "text-base font-semibold text-foreground";
const bodyClass = "mt-4 text-pretty text-sm leading-6 text-muted-foreground";
const listClass = "mt-4 text-sm leading-6 text-muted-foreground";
const itemClass = "flex items-start gap-3 border-t border-border py-3 last:pb-0";
const logoClass =
  "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px]";
const highlightClass =
  "rounded-md bg-[#E3F0FF] box-decoration-clone px-1.5 py-px font-medium text-[#0B1E40]";

export default function TLDR({ alt }: { alt: Alternative }) {
  const description = getAltDescription(alt.slug, "first");
  const victoryPoints = alt.victoryPoints?.slice(0, 3) ?? [];
  const tradeoffs = alt.tradeoffs?.slice(0, 2) ?? alt.pros?.slice(0, 2) ?? [];

  return (
    <FolderSection label="Short answer" data-component="TLDR" contentClassName="flex flex-col gap-8 sm:gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          title={<>{alt.name} vs Featul: what is the short answer?</>}
        />
        <p className="rounded-full border border-[#DDD3BC] bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          Updated {ALTERNATIVES_UPDATED_LABEL}
        </p>
      </div>

      <CardGrid as="div" cols={2} listClassName="sm:grid-cols-1 lg:grid-cols-2">
        <article className={cn(cellClass, cellBodyClass)}>
          <div className={headerClass}>
            <div className="flex min-w-0 items-center gap-3">
              <span className={logoClass}>
                <AlternativeIcon
                  slug={alt.slug}
                  alt={`${alt.name} logo`}
                  size={36}
                  className="size-full object-cover"
                />
              </span>
              <p className={titleClass}>{alt.name}</p>
            </div>
          </div>
          <p className={bodyClass}>{alt.summary ?? description}</p>
          {tradeoffs.length > 0 ? (
            <ul className={listClass}>
              {tradeoffs.map((item) => (
                <li key={item} className={itemClass}>
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-[#0B1E40]/25" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </article>

        <article className={cn(cellClass, cellBodyClass)}>
          <div className={headerClass}>
            <div className="flex min-w-0 items-center gap-3">
              <span className={logoClass}>
                <FeatulLogoIcon className="size-8 text-[#2F7BD8]" size={32} />
              </span>
              <p className={titleClass}>Featul</p>
            </div>
            <Link
              href={AUTH_SIGN_IN_URL}
              className="shrink-0 rounded-xl bg-[#0B1E40] px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1E40] motion-reduce:transform-none"
              data-sln-event="cta: tldr try featul clicked"
            >
              Try free
            </Link>
          </div>
          <p className={bodyClass}>
            Featul is a modern,
            <span className={cn("ml-1", highlightClass)}>privacy‑first</span>{" "}
            {alt.name} alternative with EU hosting by default and an
            <span className={cn("ml-1", highlightClass)}>end‑to‑end workflow</span>
            : feedback boards, public roadmap, and changelog.
          </p>
          {victoryPoints.length > 0 ? (
            <ul className={listClass}>
              {victoryPoints.map((item) => (
                <li key={item} className={itemClass}>
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-[#2F7BD8]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      </CardGrid>
    </FolderSection>
  );
}
