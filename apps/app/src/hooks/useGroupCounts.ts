"use client";

import { useMemo, useRef } from "react";

/** Server totals per group, moved along by what has since changed group or been deleted here. */
export function useGroupCounts<T extends { id: string }>(
  totals: Record<string, number>,
  source: T[],
  items: T[],
  groupOf: (item: T) => string,
) {
  const seen = useRef({ source, groups: new Map<string, string>() });
  return useMemo(() => {
    if (seen.current.source !== source) {
      seen.current = { source, groups: new Map() };
    }
    const { groups } = seen.current;
    const counts: Record<string, number> = { ...totals };
    for (const item of items) {
      const group = groupOf(item);
      if (!groups.has(item.id)) groups.set(item.id, group);
      counts[group] = (counts[group] ?? 0) + 1;
    }
    for (const group of groups.values()) {
      counts[group] = (counts[group] ?? 0) - 1;
    }
    return counts;
  }, [totals, source, items, groupOf]);
}
