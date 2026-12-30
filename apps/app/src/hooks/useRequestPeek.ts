"use client";

import { useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export const REQUEST_PEEK_PARAM = "peek";

/** True where the list has room to keep showing beside the peek. */
export function canPeek() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 64rem)").matches;
}

/**
 * The request open in the side peek, kept in `?peek=` so a refresh or a shared
 * link reopens it. Changes go through history directly, so the list never reloads.
 */
export function useRequestPeek() {
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  const peekSlug = searchParams.get(REQUEST_PEEK_PARAM);

  const urlWith = useCallback(
    (slug: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (slug) params.set(REQUEST_PEEK_PARAM, slug);
      else params.delete(REQUEST_PEEK_PARAM);
      const query = params.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams],
  );

  const closePeek = useCallback(() => {
    window.history.replaceState(null, "", urlWith(null));
  }, [urlWith]);

  /** Opens that one. Picking the one already open closes the peek. */
  const openPeek = useCallback(
    (slug: string) => {
      if (slug === peekSlug) return closePeek();
      // Stepping between requests replaces the entry, so Back leaves the peek.
      const url = urlWith(slug);
      if (peekSlug) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    },
    [peekSlug, urlWith, closePeek],
  );

  return { peekSlug, openPeek, closePeek };
}
