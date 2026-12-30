"use client";

import { useEffect, useRef } from "react";

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(
    el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable),
  );
}

/** Something layered over the page, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(
    document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'),
  );
}

/** Z and X step through a list's records, and Escape closes the peek showing one. */
export function usePeekKeys(keys: { onPrev?: () => void; onNext?: () => void; onClose?: () => void }) {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { onPrev, onNext, onClose } = latest.current;
      if (event.key === "Escape") onClose?.();
      else if (event.key === "z") onPrev?.();
      else if (event.key === "x") onNext?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
