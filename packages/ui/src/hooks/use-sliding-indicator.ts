import { useCallback, useLayoutEffect, useRef } from "react";

type Box = { x: number; y: number; width: number; height: number };

/**
 * A highlight that slides between items, like framer-motion's shared `layoutId`, without
 * shipping an animation library. Render the indicator inside whichever item is active
 * and attach the returned ref; each time a new indicator mounts it plays a FLIP from
 * where the previous one was, using the Web Animations API.
 * Pass `idle` while no item is active to forget the last position, so the next one does
 * not slide in from a place the highlight has since left.
 */
export function useSlidingIndicator({
  duration = 260,
  easing = "cubic-bezier(0.22, 1, 0.36, 1)",
  idle = false,
}: { duration?: number; easing?: string; idle?: boolean } = {}) {
  const last = useRef<Box | null>(null);
  const lastEl = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!idle) return;
    last.current = null;
    lastEl.current = null;
  }, [idle]);

  return useCallback(
    (el: HTMLElement | null) => {
      // Re-attaching the same node (React StrictMode calls refs twice) is not a move:
      // measuring it now would read the mid-slide box and play the slide in reverse.
      if (!el || el === lastEl.current) return;
      lastEl.current = el;
      // Layout position, not the drawn one: a menu measured while it is still zooming or
      // parked off-screen would otherwise send the highlight flying.
      const box = { x: 0, y: 0, width: el.offsetWidth, height: el.offsetHeight };
      for (let node: Element | null = el; node instanceof HTMLElement; node = node.offsetParent) {
        box.x += node.offsetLeft;
        box.y += node.offsetTop;
      }
      const from = last.current;
      last.current = box;
      if (!from || typeof el.animate !== "function") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const dx = from.x - box.x;
      const dy = from.y - box.y;
      if (!dx && !dy && from.width === box.width && from.height === box.height)
        return;
      el.animate(
        [
          {
            transform: `translate(${dx}px, ${dy}px)`,
            width: `${from.width}px`,
            height: `${from.height}px`,
          },
          {
            transform: "translate(0, 0)",
            width: `${box.width}px`,
            height: `${box.height}px`,
          },
        ],
        { duration, easing },
      );
    },
    [duration, easing],
  );
}
