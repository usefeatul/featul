"use client";

import { useRef } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";

/**
 * Puts data the server already loaded into the query cache before anything
 * below reads it, on the server render and the first client render alike, so
 * those parts paint filled in instead of popping in after a fetch. Data already
 * in the cache wins; the queries still refresh in the background as usual.
 */
export function QuerySeed({ entries }: { entries: { queryKey: QueryKey; data: unknown }[] }) {
  const queryClient = useQueryClient();
  const seeded = useRef(false);
  if (!seeded.current) {
    seeded.current = true;
    for (const { queryKey, data } of entries) {
      if (queryClient.getQueryData(queryKey) === undefined) queryClient.setQueryData(queryKey, data);
    }
  }
  return null;
}
