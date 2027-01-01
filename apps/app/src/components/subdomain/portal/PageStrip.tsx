"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { BackIcon } from "@/components/global/icons";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { hasPortalHistory } from "@/lib/portal-history";

/** Share as a soft button on the strip. */
export const stripShareClass = "bg-[#37352F]/[0.06] hover:bg-[#37352F]/[0.1] dark:bg-white/[0.07] dark:hover:bg-white/[0.1]";

/**
 * The bar of an idea or update on a page of its own: a tinted strip right under the navbar, running the
 * full width with a line above and below, its contents on the navbar's edges. The way back and the
 * side peek sit on the left as icons; the page's own bar (share, copy link, more) fills the right.
 */
export function PageStrip({
  backHref,
  backLabel,
  peekHref,
  children,
}: {
  backHref: string;
  /** "Back to changelog" */
  backLabel: string;
  peekHref: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  // Back to where they were, scroll and filters included; a fresh list when they arrived here first.
  const goBack = (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!hasPortalHistory()) return;
    event.preventDefault();
    router.back();
  };

  return (
    <div
      className={cn(
        "relative isolate flex h-11 min-w-0 items-center gap-0.5",
        // Desktop: flush under the navbar, the tint and lines reaching both sides of the window (main clips the rest).
        "md:-mt-8 md:mb-6 md:before:absolute md:before:inset-y-0 md:before:-inset-x-[100vw] md:before:-z-10 md:before:border-y",
        "md:before:border-[#E9E9E7] md:before:bg-[#FBFBFA] md:dark:before:border-white/[0.08] md:dark:before:bg-white/[0.025]",
      )}
    >
      <BarTip label={backLabel}>
        <Link href={backHref} aria-label={backLabel} onClick={goBack} className={cn(barButtonClass, "-ml-1.5")}>
          <BackIcon />
        </Link>
      </BarTip>
      <BarTip label="Open in side peek">
        <Link href={peekHref} aria-label="Open in side peek" className={cn(barButtonClass, "max-lg:hidden")}>
          <SidePeekIcon />
        </Link>
      </BarTip>
      <div className="min-w-0 flex-1" />
      {children}
    </div>
  );
}

/** What the page's own bar needs to sit in the strip: no height, padding or background of its own. */
export const stripBarClass = "-mr-1.5 h-9 bg-transparent px-0 sm:px-0";
