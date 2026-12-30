"use client";

import type { InitialActivity } from "@/types/activity";


import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { markRequestPageStale, prefetchRequestPage, requestPageKey } from "@/lib/request/page-cache";
import { PostImageGallery } from "@/components/post/PostImageGallery";
import Header from "./header";
import Navigator, { type RequestNavigatorPage } from "./navigator";
import { useRequestPanel } from "@/hooks/useRequestPanel";
import { useRequestNavigation } from "@/hooks/useRequestNavigation";
import { buildRequestsUrl } from "@/utils/request";
import { VoteRow } from "./voters";
import Discussion from "./discussion";
import ClassicDiscussion from "@/components/classic/requests/discussion";
import { useIsClassicDashboard } from "@/components/providers/DashboardDesign";
import { RequestControls, RequestMeta } from "./properties";
import type { CommentData } from "../../types/comment";
import { EditIcon } from "@/components/global/icons";
import EditPostModal from "../subdomain/request/EditPostModal";
import type { RequestDetailData } from "@/types/request";
import { isOnboardingPost } from "@/lib/onboarding/post";
import { OnboardingPostContent } from "./OnboardingPostContent";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { getDisplayUser } from "@/utils/user";
import RoleBadge from "../global/RoleBadge";
import { MergeSubmissionSection } from "./MergeSubmission";
import { Linkify } from "@/components/post/linkify";
import { usePanelShortcut } from "@/hooks/shortcut";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import RequestPage from "./page/RequestPage";
import RequestBar, { BarTip, barButtonClass } from "./page/RequestBar";
import { SidePeekIcon } from "./page/icons";
import Link from "next/link";
import { BackButton } from "@/components/global/BackButton";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { isMarkdownDescription, RichDescriptionBody } from "@/components/post/RichDescription";

type RequestDetailProps = {
  post: RequestDetailData;
  /** The slug in the URL; the post data doesn't carry it. */
  postSlug: string;
  workspaceSlug: string;
  initialPanelOpen?: boolean;
  initialPanelWidth?: number;
  initialNavigatorPage?: RequestNavigatorPage;
  readonly?: boolean;
  initialComments?: CommentData[];
  initialActivity?: InitialActivity;
  initialCollapsedIds?: string[];
  navigation?: {
    prev: { slug: string; title: string } | null;
    next: { slug: string; title: string } | null;
  };
};

export default function RequestDetail(props: RequestDetailProps) {
  const classic = useIsClassicDashboard();
  return classic ? <ClassicRequestDetail {...props} /> : <RequestFullPage {...props} />;
}

/** The new design: the request as a full Notion-style page, the same page the side peek shows. */
function RequestFullPage({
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

/** The request page from before the redesign, kept for the classic dashboard. */
function ClassicRequestDetail({
  post,
  workspaceSlug,
  readonly = false,
  initialPanelOpen = false,
  initialPanelWidth,
  initialNavigatorPage,
  initialComments,
  initialActivity,
  initialCollapsedIds,
  navigation,
}: RequestDetailProps) {
  const { prevHref, nextHref, searchParams } = useRequestNavigation(
    workspaceSlug,
    navigation,
  );
  const backHref = buildRequestsUrl(workspaceSlug, searchParams, {});
  const classic = useIsClassicDashboard();
  const [listOpen, toggleList] = useRequestPanel(initialPanelOpen);
  usePanelShortcut(() => toggleList(!listOpen));
  useEffect(() => {
    document.getElementById("request-detail-scroll")?.scrollTo({ top: 0 });
  }, [post.id]);
  const [editOpen, setEditOpen] = useState(false);
  const canEdit = (post.role === "admin" || post.isOwner) && !readonly;
  const author = getDisplayUser(
    post.author
      ? {
          name: post.author.name ?? undefined,
          image: post.author.image ?? undefined,
          email: post.author.email ?? undefined,
        }
      : undefined,
  );
  const showOnboardingContent = isOnboardingPost(post.metadata);
  const normalizedContent = showOnboardingContent
    ? post.content
    : post.content?.replace(/\n{2,}/g, "\n");
  return (
    <section
      data-request-detail
      className="relative -mx-4 flex h-[calc(100dvh-var(--workspace-mobile-nav-height))] min-w-0 overflow-hidden sm:-mx-8 lg:-mx-12 lg:h-(--workspace-frame-height) xl:-mx-16"
    >
      <Navigator
        workspaceSlug={workspaceSlug}
        postId={post.id}
        open={listOpen}
        onClose={() => toggleList(false)}
        initialWidth={initialPanelWidth}
        initialPage={initialNavigatorPage}
      />
      <div
        id="request-detail-scroll"
        className="scrollbar-hide min-w-0 flex-1 overflow-y-auto overscroll-contain bg-background"
      >
        <Header
          title={post.title}
          postId={post.id}
          workspaceSlug={workspaceSlug}
          backHref={backHref}
          prevHref={prevHref}
          nextHref={nextHref}
          readonly={readonly}
          onOpenList={listOpen ? undefined : () => toggleList(true)}
        />
        <div className="px-4 sm:px-8">
          <div className="mx-auto w-full max-w-[720px] pb-10 pt-5 sm:pt-7 lg:pt-8">
            <div className="flex min-w-0 flex-col gap-4">
              <article className="flex min-w-0 flex-col gap-5 pb-2">
                <header className="space-y-5">
                  <div className="flex items-center gap-3">
                    <span className="relative flex shrink-0">
                      <PersonAvatar
                        name={author.name}
                        image={post.authorPhoto}
                        seed={post.authorSeed || post.id}
                        className="size-11 rounded-[50%]"
                      />
                      <RoleBadge
                        role={post.role}
                        isOwner={post.isOwner}
                        isFeatul={post.isFeatul}
                      />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium">
                        {author.name}
                      </p>
                      <RequestMeta
                        key={post.id}
                        post={post}
                        workspaceSlug={workspaceSlug}
                        readonly={readonly}
                      />
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <h1 className="min-w-0 text-xl font-semibold leading-snug tracking-tight wrap-break-word text-foreground sm:text-2xl">
                      {post.title}
                    </h1>
                    {canEdit ? (
                      <ActionTooltip label="Edit post">
                        <button
                          type="button"
                          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:mt-0.5"
                          onClick={() => setEditOpen(true)}
                          aria-label="Edit post"
                        >
                          <EditIcon className="size-3.5" />
                        </button>
                      </ActionTooltip>
                    ) : null}
                  </div>
                </header>

                {normalizedContent ? (
                  showOnboardingContent ? (
                    <OnboardingPostContent content={normalizedContent} />
                  ) : isMarkdownDescription(post.metadata) ? (
                    <RichDescriptionBody content={post.content ?? ""} className="text-foreground/85" />
                  ) : (
                    <div className="prose min-w-0 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-foreground/85 dark:prose-invert">
                      <Linkify content={normalizedContent} />
                    </div>
                  )
                ) : null}
                <PostImageGallery
                  image={post.image}
                  metadata={post.metadata}
                  alt={post.title}
                />
                <MergeSubmissionSection
                  pills
                  mergedInto={post.mergedInto}
                  mergedIntoHref={
                    post.mergedInto
                      ? `/workspaces/${workspaceSlug}/requests/${post.mergedInto.slug}`
                      : undefined
                  }
                  mergedSources={post.mergedSources}
                  mergedCount={post.mergedCount}
                  sourceHref={(slug) =>
                    `/workspaces/${workspaceSlug}/requests/${slug}`
                  }
                />
                <VoteRow
                  key={post.id}
                  postId={post.id}
                  workspaceSlug={workspaceSlug}
                  upvotes={post.upvotes}
                  hasVoted={post.hasVoted}
                  initialVoters={post.voters}
                  readonly={readonly}
                >
                  <RequestControls post={post} readonly={readonly} />
                </VoteRow>
              </article>
              {classic ? (
                <ClassicDiscussion
                  key={post.id}
                  plain
                  postId={post.id}
                  initialCount={post.commentCount}
                  workspaceSlug={workspaceSlug}
                  surface="workspace"
                  allowComments={post.allowComments}
                  initialComments={initialComments}
                  initialActivity={initialActivity}
                  initialCollapsedIds={initialCollapsedIds}
                />
              ) : (
                <Discussion
                  key={post.id}
                  plain
                  postId={post.id}
                  initialCount={post.commentCount}
                  workspaceSlug={workspaceSlug}
                  surface="workspace"
                  allowComments={post.allowComments}
                  initialComments={initialComments}
                  initialActivity={initialActivity}
                  initialCollapsedIds={initialCollapsedIds}
                  mergedSources={post.mergedSources}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      {canEdit ? (
        <EditPostModal
          open={editOpen}
          onOpenChange={setEditOpen}
          workspaceSlug={workspaceSlug}
          post={post}
        />
      ) : null}
    </section>
  );
}
