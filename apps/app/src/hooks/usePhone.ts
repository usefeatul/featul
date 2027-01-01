"use client";

import { useSyncExternalStore } from "react";

const PHONE_QUERY = "(max-width: 47.99rem)";

/** True on a phone, where dialogs open as bottom sheets or full screens instead. */
export function usePhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PHONE_QUERY);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}
