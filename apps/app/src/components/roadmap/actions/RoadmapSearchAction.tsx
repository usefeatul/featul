"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  WorkspaceSearchAction,
  type WorkspaceSearchResult,
} from "@/components/global/WorkspaceSearchAction";
import { workspaceCommands } from "@/components/global/search/WorkspaceCommands";
import { buildRoadmapUrl } from "@/utils/roadmap/url";
import { getSlugFromPath } from "@/config/nav";

export default function RoadmapSearchAction({
  className = "",
  compact = false,
  row = false,
  bare = false,
  onNavigate,
}: {
  className?: string;
  compact?: boolean;
  row?: boolean;
  /** No raised tile behind the icon, for bars that style the button themselves. */
  bare?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);

  const slug = React.useMemo(() => getSlugFromPath(pathname), [pathname]);
  const currentSearch = searchParams.get("search") || "";

  const runSearch = (value: string) => {
    setPendingHref(buildRoadmapUrl(slug, searchParams, { search: value }));
  };

  React.useEffect(() => {
    if (!pendingHref) return;
    router.push(pendingHref);
    setPendingHref(null);
  }, [pendingHref, router]);

  return (
    <WorkspaceSearchAction
      workspaceSlug={slug}
      currentSearch={currentSearch}
      className={className}
      buttonVariant={bare ? "ghost" : "card"}
      placeholder="Search roadmap…"
      showShortcut={!compact}
      showLabel={!compact}
      compact={compact}
      row={row}
      showNoResults
      commands={workspaceCommands}
      onNavigate={onNavigate}
      onSearchSubmit={runSearch}
      onClearSearch={() => runSearch("")}
      onResultSelect={(result: WorkspaceSearchResult) => {
        setPendingHref(`/workspaces/${slug}/requests/${result.slug}`);
      }}
    />
  );
}
