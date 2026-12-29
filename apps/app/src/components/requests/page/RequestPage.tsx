"use client";

import React, { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import type { InitialActivity } from "@/types/activity";
import type { CommentData } from "@/types/comment";
import type { RequestDetailData, RequestFlags } from "@/types/request";
import { normalizeRoadmapStatus, type RoadmapStatus } from "@/lib/roadmap";
import { isOnboardingPost } from "@/lib/onboarding/post";
import { getDisplayUser } from "@/utils/user";
import { relativeTime } from "@/lib/time";
import type { Editor } from "@featul/editor";
import { PostImageGallery } from "@/components/post/PostImageGallery";
import { Linkify } from "@/components/post/linkify";
import { isMarkdownDescription, RichDescriptionBody } from "@/components/post/RichDescription";
import CommentList from "@/components/comments/CommentList";
import StatusIcon from "../StatusIcon";
import { OnboardingPostContent } from "../OnboardingPostContent";
import { PageProperties, RequestLink } from "./PageProperties";
import PageVoters from "./PageVoters";
import PageActivity from "./PageActivity";
import { notion } from "./notion";
import { DocPropIcon, EmptyDocIcon } from "./icons";
import { EmptyNote } from "./empty";
import { usePostAutosave } from "./autosave";
import { usePageImages } from "./images";
import { descriptionDoc, EditableDescription, EditableTitle, EditFooter } from "./editable";

/** What the bar above the page needs from it. */
export type RequestBarState = {
  featured: boolean;
  toggleFeatured: () => void;
  showComments: () => void;
};

export type RequestPageProps = {
  post: RequestDetailData;
  workspaceSlug: string;
  readonly?: boolean;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  initialActivity?: InitialActivity;
  /** `peek` is the copy beside the list: properties, comments and the description only. */
  size?: "page" | "peek";
  requestHref: (slug: string) => string;
  /** Opens another request in place, as the side peek does. */
  onOpenRequest?: (slug: string) => void;
  onStatusChange?: (status: RoadmapStatus) => void;
  renderBar: (state: RequestBarState) => React.ReactNode;
};

const titleClass =
  "min-w-0 text-[32px] font-bold leading-10 tracking-[-0.015em] wrap-break-word sm:text-[40px] sm:leading-[48px]";

const sectionHeading = cn("pb-2 text-xl font-semibold leading-7 tracking-[-0.01em]", notion.text);

/** A request laid out like a Notion page, as in the Paper mock. */
export default function RequestPage({
  post,
  workspaceSlug,
  readonly = false,
  initialComments,
  initialCollapsedIds,
  initialActivity,
  size = "page",
  requestHref,
  onOpenRequest,
  onStatusChange,
  renderBar,
}: RequestPageProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RoadmapStatus>(normalizeRoadmapStatus(post.roadmapStatus || "pending"));
  const [flags, setFlags] = useState<RequestFlags>({
    isPinned: !!post.isPinned,
    isLocked: !!post.isLocked,
    isFeatured: !!post.isFeatured,
  });
  const [votes, setVotes] = useState(post.upvotes);
  const commentsRef = useRef<HTMLDivElement>(null);
  const canEdit = (post.role === "admin" || post.isOwner) && !readonly;
  const markdown = isMarkdownDescription(post.metadata);
  const [title, setTitle] = useState(post.title);
  const [focus, setFocus] = useState<"title" | "description" | null>(null);
  const [initialDoc] = useState(() => descriptionDoc(post.content, markdown));
  const descriptionRef = useRef<Editor | null>(null);
  const autosave = usePostAutosave({ postId: post.id, title: post.title, content: post.content ?? "", markdown });
  const gallery = usePageImages({
    postId: post.id,
    workspaceSlug,
    boardSlug: post.boardSlug,
    image: post.image,
    metadata: post.metadata,
  });
  const author = getDisplayUser(
    post.author
      ? {
          name: post.author.name ?? undefined,
          image: post.author.image ?? undefined,
          email: post.author.email ?? undefined,
        }
      : undefined,
  );
  const onboarding = isOnboardingPost(post.metadata);
  const content = onboarding ? post.content : post.content?.replace(/\n{2,}/g, "\n");
  const peek = size === "peek";
  const mergedSources = post.mergedSources ?? [];

  const changeStatus = (next: RoadmapStatus) => {
    setStatus(next);
    onStatusChange?.(next);
  };

  const toggleFeatured = async () => {
    const next = !flags.isFeatured;
    setFlags((current) => ({ ...current, isFeatured: next }));
    try {
      const res = await client.board.updatePostMeta.$post({ postId: post.id, isFeatured: next });
      if (!res.ok) throw new Error("Could not update");
      void queryClient.invalidateQueries({ queryKey: ["post-activity", post.id] });
    } catch {
      setFlags((current) => ({ ...current, isFeatured: !next }));
      toast.error("Couldn't change the Featured flag. Please try again.");
    }
  };

  const focusChange = (field: "title" | "description") => (focused: boolean) => {
    setFocus((current) => (focused ? field : current === field ? null : current));
    if (!focused) void autosave.flush();
  };

  const showComments = () => {
    commentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", notion.font)}>
      {renderBar({ featured: Boolean(flags.isFeatured), toggleFeatured, showComments })}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <article
          className={cn(
            "mx-auto flex w-full min-w-0 flex-col",
            peek ? "px-6 pb-20 pt-5 sm:px-14" : "max-w-[808px] px-6 pb-28 pt-8 lg:pt-12",
          )}
        >
          <StatusIcon status={status} className="size-10" />
          <div className="pb-2.5 pt-3.5">
            {canEdit ? (
              <EditableTitle
                value={title}
                onChange={(next) => {
                  setTitle(next);
                  autosave.queue({ title: next });
                }}
                onEnter={() => descriptionRef.current?.commands.focus("start")}
                onFocusChange={focusChange("title")}
                className={cn(titleClass, notion.text)}
              />
            ) : (
              <h1 className={cn(titleClass, notion.text)}>{post.title}</h1>
            )}
          </div>

          <PageProperties
            post={post}
            workspaceSlug={workspaceSlug}
            readonly={readonly}
            status={status}
            onStatusChange={changeStatus}
            flags={flags}
            onFlagsChange={setFlags}
            votes={votes}
            authorName={author.name}
            requestHref={requestHref}
            onOpenRequest={onOpenRequest}
            expanded={!peek}
          />

          <div className={cn("flex flex-col gap-1 border-t pt-5 pb-6", notion.divider)}>
            {canEdit && !onboarding ? (
              <>
                <EditableDescription
                  initialContent={initialDoc}
                  editorRef={descriptionRef}
                  onChange={(next) => autosave.queue({ content: next })}
                  onFocusChange={focusChange("description")}
                  onAddImage={gallery.full ? undefined : gallery.pick}
                />
                <div className="pt-2.5">
                  <EditFooter
                    status={autosave.status}
                    problem={autosave.problem}
                    editing={focus !== null}
                    editingTitle={focus === "title"}
                    onRetry={() => void autosave.flush()}
                  />
                </div>
                <input {...gallery.inputProps} />
                <div className="pt-1 empty:hidden">
                  <PostImageGallery
                    items={gallery.images}
                    alt={title}
                    onRemove={gallery.remove}
                    removeDisabled={gallery.uploading}
                    removeOnHover
                  />
                </div>
              </>
            ) : (
              <>
                {content ? (
                  onboarding ? (
                    <OnboardingPostContent content={content} />
                  ) : markdown ? (
                    <RichDescriptionBody content={post.content ?? ""} className={cn("py-[3px]", notion.text)} />
                  ) : (
                    <div className={cn("min-w-0 wrap-break-word whitespace-pre-wrap py-[3px] text-base leading-[26px]", notion.text)}>
                      <Linkify content={content} />
                    </div>
                  )
                ) : (
                  <EmptyNote icon={EmptyDocIcon} className="py-[7px]">
                    No description
                  </EmptyNote>
                )}
                <div className="pt-3 empty:hidden">
                  <PostImageGallery image={post.image} metadata={post.metadata} alt={post.title} />
                </div>
              </>
            )}
          </div>

          <div
            ref={commentsRef}
            aria-label="Comments"
            role="region"
            className={cn("scroll-mt-4 border-t pt-6", notion.divider)}
          >
            <h2 className={sectionHeading}>Comments</h2>
            <CommentList
              inlineComposer
              plain
              hideHeading
              postId={post.id}
              initialCount={post.commentCount}
              workspaceSlug={workspaceSlug}
              surface="workspace"
              allowComments={post.allowComments}
              initialComments={initialComments}
              initialCollapsedIds={initialCollapsedIds}
            />
          </div>

          {!peek && mergedSources.length > 0 ? (
            <section id="merged-requests" aria-labelledby="merged-requests-heading" className="scroll-mt-4 pt-9">
              <h2 id="merged-requests-heading" className={sectionHeading}>
                Merged requests
              </h2>
              <ul className="flex flex-col">
                {mergedSources.map((source) => {
                  const date = source.mergedAt || source.publishedAt || source.createdAt;
                  return (
                    <li key={source.id} className="flex h-9 items-center gap-[18px]">
                      <DocPropIcon className={cn("size-4 shrink-0", notion.icon)} />
                      <RequestLink
                        slug={source.slug}
                        title={source.title || "Merged request"}
                        requestHref={requestHref}
                        onOpenRequest={onOpenRequest}
                        className="flex-1 text-[15px] leading-5"
                      />
                      {typeof source.upvotes === "number" ? (
                        <span className={cn("hidden w-[90px] shrink-0 text-right text-[13px] tabular-nums sm:block", notion.faint)}>
                          {source.upvotes} {source.upvotes === 1 ? "vote" : "votes"}
                        </span>
                      ) : null}
                      {date ? (
                        <span className={cn("w-[110px] shrink-0 text-right text-[13px]", notion.faint)} suppressHydrationWarning>
                          {relativeTime(date)}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {!peek ? (
            <>
              <PageVoters
                postId={post.id}
                workspaceSlug={workspaceSlug}
                upvotes={post.upvotes}
                hasVoted={post.hasVoted}
                initialVoters={post.voters}
                readonly={readonly}
                onUpvotesChange={setVotes}
              />
              <div className="pt-9">
                <PageActivity
                  postId={post.id}
                  workspaceSlug={workspaceSlug}
                  initialActivity={initialActivity}
                  mergedSources={post.mergedSources}
                />
              </div>
            </>
          ) : null}
        </article>
      </div>
    </div>
  );
}
