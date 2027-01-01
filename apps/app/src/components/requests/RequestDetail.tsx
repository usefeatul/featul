"use client";

import type { InitialActivity } from "@/types/activity";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { markRequestPageStale, prefetchRequestPage, requestPageKey } from "@/lib/request/page-cache";
import { useRequestNavigation } from "@/hooks/useRequestNavigation";
import { buildRequestsUrl } from "@/utils/request";
import type { CommentData } from "../../types/comment";
import type { RequestDetailData } from "@/types/request";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import RequestPage from "./page/RequestPage";
import RequestBar, { BarTip, barButtonClass } from "./page/RequestBar";
import { SidePeekIcon } from "./page/icons";
import Link from "next/link";
import { BackButton } from "@/components/global/BackButton";

type RequestDetailProps = {
  post: RequestDetailData;
  /** The slug in the URL; the post data doesn't carry it. */
  postSlug: string;
  workspaceSlug: string;
  readonly?: boolean;
  initialComments?: CommentData[];
  initialActivity?: InitialActivity;
  initialCollapsedIds?: string[];
  navigation?: {
    prev: { slug: string; title: string } | null;
    next: { slug: string; title: string } | null;
  };
};

/** The request as a full Notion-style page, the same page the side peek shows. */
export default function RequestDetail({
  post,
  postSlug,
  workspaceSlug,
  readonly = false,
  initialComments,
  initialActivity,
  initialCollapsedIds,
  navigation,
}: RequestDetailProps) {
  const { prevHref, nextHref, searchParams } = useRequestNavigation(
    workspaceSlug,
    navigation,
  );
  const listQuery = searchParams.toString();
  const backHref = buildRequestsUrl(workspaceSlug, searchParams, {});
  const peekParams = new URLSearchParams(listQuery);
  peekParams.set(REQUEST_PEEK_PARAM, postSlug);
  const peekHref = `/workspaces/${workspaceSlug}/requests?${peekParams.toString()}`;
  const requestHref = (slug: string) =>
    `/workspaces/${workspaceSlug}/requests/${slug}${listQuery ? `?${listQuery}` : ""}`;

  // Leave what the server sent in the shared cache, so the side peek and a
  // return visit open this request at once.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (readonly) return;
    queryClient.setQueryData(requestPageKey(workspaceSlug, postSlug, listQuery), {
      post,
      workspaceSlug,
      initialComments: initialComments ?? [],
      initialActivity,
      initialCollapsedIds: initialCollapsedIds ?? [],
      navigation: navigation ?? { prev: null, next: null },
    });
    // Changes made here (status, votes, tags) refresh it on the next open.
    return () => markRequestPageStale(queryClient, workspaceSlug, postSlug);
  }, [queryClient, readonly, workspaceSlug, postSlug, listQuery, post, initialComments, initialActivity, initialCollapsedIds, navigation]);

  // Warm the previous and next requests so stepping between them is instant.
  const prevSlug = navigation?.prev?.slug;
  const nextSlug = navigation?.next?.slug;
  useEffect(() => {
    if (readonly) return;
    for (const neighbour of [nextSlug, prevSlug]) {
      if (neighbour) void prefetchRequestPage(queryClient, workspaceSlug, neighbour, listQuery);
    }
  }, [queryClient, readonly, workspaceSlug, listQuery, prevSlug, nextSlug]);

  return (
    <section
      data-request-detail
      className="relative -mx-4 flex h-[calc(100dvh-var(--workspace-mobile-nav-height))] min-w-0 flex-col overflow-hidden bg-background sm:-mx-8 lg:-mx-12 lg:h-(--workspace-frame-height) xl:-mx-16"
    >
      <RequestPage
        key={post.id}
        post={post}
        workspaceSlug={workspaceSlug}
        readonly={readonly}
        initialComments={initialComments}
        initialActivity={initialActivity}
        initialCollapsedIds={initialCollapsedIds}
        requestHref={requestHref}
        renderBar={({ featured, toggleFeatured, showComments }) => (
          <RequestBar
            leading={
              <>
                <BackButton href={backHref} label="requests" className="size-7 rounded-[6px]" />
                <BarTip label="Open in side peek">
                  <Link href={peekHref} aria-label="Open in side peek" className={`${barButtonClass} hidden lg:inline-flex`}>
                    <SidePeekIcon />
                  </Link>
                </BarTip>
              </>
            }
            prev={{ href: prevHref }}
            next={{ href: nextHref }}
            post={{ id: post.id, slug: postSlug, title: post.title, updatedAt: post.updatedAt, featured }}
            workspaceSlug={workspaceSlug}
            backHref={backHref}
            readonly={readonly}
            onToggleFeatured={toggleFeatured}
            onShowComments={showComments}
          />
        )}
      />
    </section>
  );
}
