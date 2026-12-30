"use client";

import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import RequestDetail from "@/components/requests/RequestDetail";
import { useIsClassicDashboard } from "@/components/providers/DashboardDesign";
import { cachedRequestPage } from "@/lib/request/page-cache";

/**
 * Opening a request's full page shows it straight away from data already in
 * hand (the side peek, a hover on its row, an earlier visit) while the server
 * renders the page. With nothing cached it stays empty rather than flashing
 * skeleton bars.
 */
export default function Loading() {
  const params = useParams<{ slug: string; post: string }>();
  const queryClient = useQueryClient();
  const classic = useIsClassicDashboard();
  const data = classic ? undefined : cachedRequestPage(queryClient, params.slug, params.post);
  if (!data) return null;
  return (
    <RequestDetail
      post={data.post}
      postSlug={params.post}
      workspaceSlug={data.workspaceSlug}
      initialComments={data.initialComments}
      initialActivity={data.initialActivity}
      initialCollapsedIds={data.initialCollapsedIds}
      navigation={data.navigation}
    />
  );
}
