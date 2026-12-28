"use client";

import React, { useSyncExternalStore } from "react";

/** What a detail page is showing, for the last crumbs of the top bar. */
export type BreadcrumbPage = { label: string; status?: string | null };

type Listener = () => void;
const listeners = new Set<Listener>();
let current: BreadcrumbPage | null = null;

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(next: BreadcrumbPage | null) {
  current = next;
  for (const listener of listeners) listener();
}

/** Names the open record in the breadcrumb for as long as its page is mounted. */
export function useBreadcrumbPage(label: string | null | undefined, status?: string | null) {
  React.useEffect(() => {
    if (!label) return;
    const page = { label, status };
    publish(page);
    return () => {
      if (current === page) publish(null);
    };
  }, [label, status]);
}

export function useCurrentBreadcrumbPage() {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
