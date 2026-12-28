import React from "react";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import CommentForm from "./CommentForm";
import CommentThread from "./CommentThread";
import { useSession } from "@featul/auth/client";
import type { CommentData } from "../../types/comment";
import { getBrowserFingerprint } from "@/utils/fingerprint";
import { useEffect, useState } from "react";
import CommentsDisabledState from "./CommentsDisabledState";
import {
  getCommentsQueryKey,
  toCommentListResponse,
  type CommentListResponse,
  type CommentSurface,
} from "@/lib/comment/shared";
import {
  settingsCardInnerClass,
  settingsCardShellClass,
  settingsSurfaceHeaderClass,
} from "@/components/settings/global/SectionCard";
import { cn } from "@featul/ui/lib/utils";
import { commentCardInnerClass, commentCardShellClass } from "./styles";

export type DiscussionData = {
  comments: CommentData[];
  currentUserId: string | null;
  refetch: () => void;
};

interface CommentListProps {
  postId: string;
  renderDiscussion?: (
    thread: React.ReactNode,
    count: number,
    data: DiscussionData,
  ) => React.ReactNode;
  /** A single flat card for the comment box, used by the workspace timeline. */
  flatComposer?: boolean;
  hideHeading?: boolean;
  plain?: boolean;
  initialCount?: number;
  workspaceSlug?: string;
  surface?: CommentSurface;
  allowComments?: boolean;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  hidePublicMemberIdentity?: boolean;
}

export default function CommentList({
  postId,
  plain = false,
  hideHeading = false,
  renderDiscussion,
  initialCount: _initialCount = 0,
  workspaceSlug,
  surface = "workspace",
  allowComments = true,
  initialComments,
  initialCollapsedIds,
  hidePublicMemberIdentity,
  flatComposer = false,
}: CommentListProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id || null;
  const [fingerprint, setFingerprint] = useState<string | null>(null);

  useEffect(() => {
    getBrowserFingerprint().then(setFingerprint);
  }, []);

  const queryKey = getCommentsQueryKey(postId, surface);

  const { data: commentsData, refetch } = useQuery<CommentListResponse>({
    queryKey,
    queryFn: async () => {
      const res = await client.comment.list.$get({
        postId,
        fingerprint: fingerprint || undefined,
        surface,
      });
      if (!res.ok) {
        throw new Error("Failed to fetch comments");
      }
      return toCommentListResponse(await res.json());
    },
    staleTime: 30_000,
    gcTime: 300_000,
    placeholderData: (previousData) => previousData,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    initialData: initialComments ? { comments: initialComments } : undefined,
    // Refresh viewer-specific reactions using the browser request after hydration.
    initialDataUpdatedAt: 0,
    enabled: allowComments,
  });

  const comments = commentsData?.comments || [];
  const commentCount = comments.length;

  const handleCommentSuccess = () => {
    refetch();
  };

  if (!allowComments) {
    return (
      <div className="space-y-4">
        <CommentsDisabledState />
        {renderDiscussion?.(null, 0, {
          comments: [],
          currentUserId,
          refetch: handleCommentSuccess,
        })}
      </div>
    );
  }

  const thread =
    commentCount > 0 ? (
      <div className={plain ? "pt-2" : settingsCardShellClass}>
        <div
          className={cn(
            !plain && settingsCardInnerClass,
            "overflow-hidden p-0",
          )}
        >
          <CommentThread
            postId={postId}
            comments={comments}
            currentUserId={currentUserId}
            onUpdate={handleCommentSuccess}
            workspaceSlug={workspaceSlug}
            surface={surface}
            initialCollapsedIds={initialCollapsedIds}
            hidePublicMemberIdentity={hidePublicMemberIdentity}
          />
        </div>
      </div>
    ) : null;

  return (
    <div className="space-y-4">
      {flatComposer ? (
        <div className="mt-5 rounded-[14px]! border border-border/60 bg-card px-3.5 pb-3 pt-1.5 shadow-xs transition-shadow has-[[data-dictation=recording]]:ring-1 has-[[data-dictation=recording]]:ring-primary/50">
          <CommentForm
            postId={postId}
            onSuccess={handleCommentSuccess}
            workspaceSlug={workspaceSlug}
            surface={surface}
            placeholder="Write a comment, @ to mention a teammate…"
          />
        </div>
      ) : (
        <div className={cn(commentCardShellClass, plain && "mt-5")}>
          {!hideHeading && (
            <header className={settingsSurfaceHeaderClass}>
              <h2 className="min-w-0 text-sm font-medium leading-6 text-foreground">
                Comments
              </h2>
              <span className="text-xs tabular-nums text-accent">
                {commentCount} {commentCount === 1 ? "comment" : "comments"}
              </span>
            </header>
          )}
          <div className={commentCardInnerClass}>
            <CommentForm
              postId={postId}
              onSuccess={handleCommentSuccess}
              workspaceSlug={workspaceSlug}
              surface={surface}
            />
          </div>
        </div>
      )}
      {renderDiscussion
        ? renderDiscussion(thread, commentCount, {
            comments,
            currentUserId,
            refetch: handleCommentSuccess,
          })
        : thread}
    </div>
  );
}
