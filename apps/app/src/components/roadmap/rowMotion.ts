"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

/** How a moved row lands: a short spring, while the rows around it glide out of the way. */
const SETTLE = { duration: 280, easing: "cubic-bezier(0.34, 1.4, 0.5, 1)" };
const GLIDE = { duration: 240, easing: "cubic-bezier(0.25, 0.8, 0.3, 1)" };
const LIFTED_SHADOW = "0 18px 34px rgba(0, 0, 0, 0.35)";

type Flight = {
  id: string;
  /** Where the row is leaving from, on screen. */
  from: DOMRect;
  /** A copy of the row, to fold into a closed group. */
  ghost: HTMLElement;
  /** The colour of the lifted row. */
  surface: string;
  /** The group it is going to. */
  status: string;
};

/**
 * Animates the table between two renders. Call `capture` just before the change
 * that moves a row: the row flies from where it was held, and the rest glide.
 */
export function useRowMotion(listRef: RefObject<HTMLElement | null>) {
  const snapshot = useRef<{ tops: Map<Element, number>; flight: Flight } | null>(null);

  const capture = useCallback(
    (id: string, status: string, from: Element) => {
      const list = listRef.current;
      if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tops = new Map<Element, number>();
      for (const element of list.querySelectorAll("[data-status-group] > ul > li")) {
        tops.set(element, element.getBoundingClientRect().top);
      }
      const card = from.querySelector("[data-row-card]") ?? from;
      snapshot.current = {
        tops,
        flight: {
          id,
          status,
          from: from.getBoundingClientRect(),
          ghost: from.cloneNode(true) as HTMLElement,
          surface: getComputedStyle(card).backgroundColor,
        },
      };
    },
    [listRef],
  );

  useLayoutEffect(() => {
    const taken = snapshot.current;
    const list = listRef.current;
    if (!taken || !list) return;
    snapshot.current = null;
    const { tops, flight } = taken;

    const row = list.querySelector<HTMLElement>(`[data-row="${flight.id}"]`);
    for (const [element, top] of tops) {
      if (!element.isConnected || element === row) continue;
      const delta = top - element.getBoundingClientRect().top;
      if (delta) element.animate([{ transform: `translateY(${delta}px)` }, { transform: "none" }], GLIDE);
    }

    const body = row?.querySelector<HTMLElement>("[data-row-body]");
    if (body) {
      const to = body.getBoundingClientRect();
      const held = { backgroundColor: flight.surface, borderRadius: "9px", zIndex: 30 };
      body.animate(
        [
          {
            ...held,
            transform: `translate(${flight.from.left - to.left}px, ${flight.from.top - to.top}px) rotate(-0.9deg) scale(1.01)`,
            boxShadow: LIFTED_SHADOW,
          },
          { ...held, transform: "none", boxShadow: "0 0 0 rgba(0, 0, 0, 0)" },
        ],
        SETTLE,
      );
      // The blue flash that says "this is the one", fading once it has landed.
      const lit = { backgroundColor: "rgba(35, 131, 226, 0.22)", boxShadow: "inset 0 0 0 1px rgba(35, 131, 226, 0.6)", borderRadius: "7px" };
      body.animate(
        [lit, { ...lit, offset: 0.25 }, { backgroundColor: "rgba(35, 131, 226, 0)", boxShadow: "inset 0 0 0 1px rgba(35, 131, 226, 0)", borderRadius: "7px" }],
        { duration: 800, delay: SETTLE.duration },
      );
      return;
    }

    // The group is closed, so the row folds into its name.
    const name = list.querySelector<HTMLElement>(`[data-status-group="${flight.status}"] h2`);
    if (!name) return;
    const to = name.getBoundingClientRect();
    const { ghost, from } = flight;
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      margin: "0",
      zIndex: "60",
      pointerEvents: "none",
      transformOrigin: "top left",
      background: flight.surface,
      borderRadius: "9px",
      overflow: "hidden",
    });
    document.body.appendChild(ghost);
    ghost
      .animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(0.35, 0.6)`, opacity: 0 },
        ],
        { duration: SETTLE.duration, easing: GLIDE.easing, fill: "forwards" },
      )
      .finished.finally(() => ghost.remove());
    name.animate([{ filter: "brightness(1.6)" }, { filter: "none" }], { duration: 600, delay: SETTLE.duration });
  });

  return capture;
}
