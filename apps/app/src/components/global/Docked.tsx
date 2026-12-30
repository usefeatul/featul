"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useInBrowser } from "@/hooks/useInBrowser";

/**
 * A bar held at the bottom of the page, however long the list is. It goes in the
 * frame's dock (workspaces/[slug]/layout), which centres on what the side peek
 * leaves showing.
 */
export default function Docked({ children }: { children: ReactNode }) {
  const inBrowser = useInBrowser();
  const dock = inBrowser ? document.querySelector("[data-dock]") : null;
  if (!dock) return null;
  return (
    <>
      {/* Room to scroll the last row clear of the bar. */}
      <div aria-hidden className="h-16" />
      {createPortal(children, dock)}
    </>
  );
}
