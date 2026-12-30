"use client";

import { useRef } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";

/**
 * Puts data the server already loaded into the query cache before anything
 * below reads it, on the server render and the first client render alike, so
 * those parts paint filled in instead of popping in after a fetch. Data already
 * in the cache wins; the queries still refresh in the background as usual.
 */
export function QuerySeed({
  entries,
}: {
  /** `updatedAt` dates an entry; an old date has the query read it again straight away. */
  entries: { queryKey: QueryKey; data: unknown; updatedAt?: number }[];
}) {
  const queryClient = useQueryClient();
  const seeded = useRef(false);
  if (!seeded.current) {
    seeded.current = true;
    for (const { queryKey, data, updatedAt } of entries) {
      if (queryClient.getQueryData(queryKey) === undefined) queryClient.setQueryData(queryKey, data, { updatedAt });
    }
  }
  return null;
}
