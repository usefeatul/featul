"use client";

import { useQuery } from "@tanstack/react-query";
import { normalizePlan, type PlanKey } from "@/lib/plan";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";

/** The workspace's plan, for the plans a lock opens; "free" until it's known. */
export function useWorkspacePlan(slug: string): PlanKey {
  const { data } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(slug),
    queryFn: () => fetchWorkspaceBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
    refetchOnMount: false,
  });
  return normalizePlan(data?.plan || "free");
}
