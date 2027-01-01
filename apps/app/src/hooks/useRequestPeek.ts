"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

export const REQUEST_PEEK_PARAM = "peek";

/**
 * True where the list has room to keep showing beside the peek, and the person
 * hasn't chosen in Appearance to open pages full page instead.
 */
export function canPeek() {
  return (
    typeof window !== "undefined" &&
    document.documentElement.dataset.openIn !== "page" &&
    window.matchMedia("(min-width: 64rem)").matches
  );
}

/** The current address with the peek set to `slug`, or without one. */
function urlWith(slug: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (slug) params.set(REQUEST_PEEK_PARAM, slug);
  else params.delete(REQUEST_PEEK_PARAM);
  const query = params.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

/**
 * The request open in the side peek, kept in `?peek=` so a refresh or a shared
 * link reopens it. Changes go through history directly, so the list never reloads.
 */
export function useRequestPeek() {
  const searchParams = useSearchParams();
  const peekSlug = searchParams.get(REQUEST_PEEK_PARAM);

  // Stable, reading the address when called: rows hold on to these, and a new one each time
  // the peek moved would re-render the whole table, stalling the slide.
  const closePeek = useCallback(() => {
    window.history.replaceState(null, "", urlWith(null));
  }, []);

  /** Opens that one. Picking the one already open closes the peek. */
  const openPeek = useCallback(
    (slug: string) => {
      const current = new URLSearchParams(window.location.search).get(REQUEST_PEEK_PARAM);
      if (slug === current) return closePeek();
      // Stepping between requests replaces the entry, so Back leaves the peek.
      const url = urlWith(slug);
      if (current) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    },
    [closePeek],
  );

  return { peekSlug, openPeek, closePeek };
}
