import { useSyncExternalStore } from "react";

const subscribeNever = () => () => undefined;

/** False while rendering on the server and during hydration, for text that depends on the reader's zone. */
export function useInBrowser() {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}
