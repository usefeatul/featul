"use client";

import React, { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import type { InitialActivity } from "@/types/activity";
import type { CommentData } from "@/types/comment";
import type { RequestDetailData, RequestFlags, RequestPatch } from "@/types/request";
import { normalizeRoadmapStatus, type RoadmapStatus } from "@/lib/roadmap";
import { isOnboardingPost } from "@/lib/onboarding/post";
import { getDisplayUser } from "@/utils/user";
import type { Editor } from "@featul/editor";
import { PostImageGallery } from "@/components/post/PostImageGallery";
import { Linkify } from "@/components/post/linkify";
import { isMarkdownDescription, RichDescriptionBody } from "@/components/post/RichDescription";
import CommentList from "@/components/comments/CommentList";
import { OnboardingPostContent } from "../OnboardingPostContent";
import { PageProperties, type VoteChange } from "./PageProperties";
import { MergedToggles } from "./MergedToggles";
import PageActivity from "./PageActivity";
import { Heading, PeekDivider, peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { notion } from "./notion";
import { EmptyDocIcon } from "./icons";
import { LockIcon } from "@/components/global/icons";
import { EmptyNote } from "./empty";
import { usePostAutosave } from "./autosave";
import { usePageImages } from "./images";
import { descriptionDoc, EditableDescription, EditableTitle, EditFooter } from "./editable";

/** What the bar above the page needs from it. */
export type RequestBarState = {
  showComments: () => void;
};

export type RequestPageProps = {
  post: RequestDetailData;
  workspaceSlug: string;
  readonly?: boolean;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  initialActivity?: InitialActivity;
  requestHref: (slug: string) => string;
  /** Opens another request in place, as the side peek does. */
  onOpenRequest?: (slug: string) => void;
  onStatusChange?: (status: RoadmapStatus) => void;
  onVoteChange?: VoteChange;
  /** Tells the list what changed here (flags, title, board, tags, visibility), so its row keeps up. */
  onPatch?: (patch: RequestPatch) => void;
  renderBar: (state: RequestBarState) => React.ReactNode;
};

/** A request laid out like a Notion page: the same in the side peek and on a page of its own. */
export default function RequestPage({
  post,
  workspaceSlug,
  readonly = false,
  initialComments,
  initialCollapsedIds,
  initialActivity,
  requestHref,
  onOpenRequest,
  onStatusChange,
  onVoteChange,
  onPatch,
  renderBar,
}: RequestPageProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RoadmapStatus>(normalizeRoadmapStatus(post.roadmapStatus || "pending"));
  const [flags, setFlags] = useState<RequestFlags>({
    isPinned: !!post.isPinned,
    isLocked: !!post.isLocked,
    isFeatured: !!post.isFeatured,
  });
  const commentsRef = useRef<HTMLDivElement>(null);
  const canEdit = (post.role === "admin" || post.isOwner) && !readonly;
  // Merging and unmerging follow the Merge button: anyone who can change the request. The server checks again.
  const canMerge = !readonly;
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
  const mergedSources = post.mergedSources ?? [];

  const changeStatus = (next: RoadmapStatus) => {
    setStatus(next);
    onStatusChange?.(next);
  };

  const changeFlags = (next: RequestFlags) => {
    setFlags(next);
    onPatch?.(next);
  };

  const unlock = async () => {
    setFlags((current) => ({ ...current, isLocked: false }));
    onPatch?.({ isLocked: false });
    try {
      const res = await client.board.updatePostMeta.$post({ postId: post.id, isLocked: false });
      if (!res.ok) throw new Error("Could not update");
      void queryClient.invalidateQueries({ queryKey: ["post-activity", post.id] });
    } catch {
      setFlags((current) => ({ ...current, isLocked: true }));
      onPatch?.({ isLocked: true });
      toast.error("Couldn't unlock this request. Please try again.");
    }
  };

  const focusChange = (field: "title" | "description") => (focused: boolean) => {
    setFocus((current) => (focused ? field : current === field ? null : current));
    if (!focused) void autosave.flush();
  };

  const showComments = () => {
    commentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const description = (
    <div className="flex flex-col gap-1 pt-5 pb-6">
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
  );

  const comments = (
    <div
      ref={commentsRef}
      aria-label="Comments"
      role="region"
      className="scroll-mt-4 pt-4 pb-6"
    >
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
        lockedNote={flags.isLocked ? <LockedNote onUnlock={readonly ? undefined : unlock} /> : undefined}
      />
    </div>
  );

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", notion.font)}>
      {renderBar({ showComments })}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <article className={cn(peekColumn, "flex min-w-0 flex-col pt-3 pb-20")}>
          <div className="pb-2.5 pt-3.5">
            {canEdit ? (
              <EditableTitle
                value={title}
                onChange={(next) => {
                  setTitle(next);
                  autosave.queue({ title: next });
                  onPatch?.({ title: next });
                }}
                onEnter={() => descriptionRef.current?.commands.focus("start")}
                onFocusChange={focusChange("title")}
                className={cn(peekTitleClass, notion.text)}
              />
            ) : (
              <h1 className={cn(peekTitleClass, notion.text)}>{post.title}</h1>
            )}
          </div>

          <PageProperties
            post={post}
            workspaceSlug={workspaceSlug}
            readonly={readonly}
            status={status}
            onStatusChange={changeStatus}
            flags={flags}
            onFlagsChange={changeFlags}
            authorName={author.name}
            requestHref={requestHref}
            onOpenRequest={onOpenRequest}
            onVoteChange={onVoteChange}
            onPatch={onPatch}
          />

          {/* The request first, then the conversation about it. */}
          <PeekDivider />
          {description}

          {mergedSources.length > 0 ? (
            <section id="merged-requests" aria-label="Merged requests" className="flex scroll-mt-4 flex-col gap-1.5 pb-6">
              <Heading count={post.mergedCount ?? mergedSources.length}>Merged requests</Heading>
              <MergedToggles
                sources={mergedSources}
                canUnmerge={canMerge}
                requestHref={requestHref}
                onOpenRequest={onOpenRequest}
              />
            </section>
          ) : null}

          <PeekDivider />
          {comments}

          <PageActivity postId={post.id} initialActivity={initialActivity} mergedSources={post.mergedSources} canUnmerge={canMerge} />
        </article>
      </div>
    </div>
  );
}

/** Stands in for the comment box on a locked request, where every new comment is refused. */
function LockedNote({ onUnlock }: { onUnlock?: () => void }) {
  return (
    <p className={cn("flex min-h-8 items-center gap-2 text-sm", notion.faint)}>
      <LockIcon aria-hidden className="size-3.5 shrink-0" />
      Locked, so no one can comment.
      {onUnlock ? (
        <button
          type="button"
          onClick={onUnlock}
          className={cn(
            "cursor-pointer rounded-[3px] underline decoration-current/30 underline-offset-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            notion.label,
            "hover:decoration-current",
          )}
        >
          Unlock
        </button>
      ) : null}
    </p>
  );
}
