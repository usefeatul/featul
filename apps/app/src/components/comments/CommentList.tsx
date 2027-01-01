import React from "react";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import CommentForm from "./CommentForm";
import RichCommentForm from "./RichCommentForm";
import { EmptyNote } from "@/components/requests/page/empty";
import { EmptyCommentsIcon } from "@/components/requests/page/icons";
import { CommentsGhost } from "@/components/subdomain/ghosts";
import CommentThread from "./CommentThread";
import { useSession } from "@featul/auth/client";
import type { CommentData } from "../../types/comment";
import { getBrowserFingerprint } from "@/utils/fingerprint";
import { useCallback, useEffect, useState } from "react";
import { LoadMore } from "@/components/global/LoadMore";
import { AnimatePresence, motion } from "framer-motion";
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
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { getInitials } from "@/utils/user";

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
  /** Comments first, then a one-line "Add a comment…" that opens the box, like a Notion page. */
  inlineComposer?: boolean;
  hideHeading?: boolean;
  plain?: boolean;
  initialCount?: number;
  workspaceSlug?: string;
  surface?: CommentSurface;
  allowComments?: boolean;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  hidePublicMemberIdentity?: boolean;
  /** Shown in place of the inline comment box, as when the request is locked. */
  lockedNote?: React.ReactNode;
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
  inlineComposer = false,
  lockedNote,
}: CommentListProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id || null;
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  /** Bumped by the empty state's "Write the first comment" to open the portal comment box. */
  const [composerRequest, setComposerRequest] = useState(0);

  useEffect(() => {
    getBrowserFingerprint().then(setFingerprint);
  }, []);

  const queryKey = getCommentsQueryKey(postId, surface);

  const { data: commentsData, refetch, isPending: isLoading } = useQuery<CommentListResponse>({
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

  if (inlineComposer) {
    return (
      <div className="flex flex-col gap-2">
        {commentCount > 0 ? (
          <PageComments
            postId={postId}
            comments={comments}
            currentUserId={currentUserId}
            onUpdate={handleCommentSuccess}
            workspaceSlug={workspaceSlug}
            surface={surface}
            hidePublicMemberIdentity={hidePublicMemberIdentity}
          />
        ) : isLoading || (surface === "public" && lockedNote) ? null : surface === "public" ? (
          <CommentsGhost onWrite={() => setComposerRequest((n) => n + 1)} />
        ) : (
          <EmptyNote icon={EmptyCommentsIcon} className="h-8">
            No comments yet
          </EmptyNote>
        )}
        {lockedNote ?? (<InlineComposer
          openRequest={composerRequest}
          postId={postId}
          onSuccess={handleCommentSuccess}
          workspaceSlug={workspaceSlug}
          surface={surface}
          name={session?.user?.name ?? ""}
          image={session?.user?.image ?? null}
        />)}
      </div>
    );
  }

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

/** The plain line's height, where the box grows from and folds back to. */
const COMPOSER_LINE = 24;
const COMPOSER_EASE = { duration: 0.2, ease: [0.2, 0, 0, 1] } as const;

/** "Add a comment…" beside your avatar; the full box opens once you click it. */
function InlineComposer({
  openRequest = 0,
  postId,
  onSuccess,
  workspaceSlug,
  surface,
  name,
  image,
}: {
  /** Goes up each time something outside, such as the empty state, asks for the box. */
  openRequest?: number;
  postId: string;
  onSuccess: () => void;
  workspaceSlug?: string;
  surface: CommentSurface;
  name: string;
  image: string | null;
}) {
  // The team writes on a plain line ("ghost line"); the portal keeps its click-to-open box.
  const [open, setOpen] = useState(false);
  const boxRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (openRequest > 0) setOpen(true);
  }, [openRequest]);

  // A click anywhere else, or Escape, folds an empty box back to the plain line. A draft stays open.
  useEffect(() => {
    if (!open) return;
    const isEmpty = () => {
      const box = boxRef.current;
      return !box?.querySelector("textarea")?.value.trim() && !box?.querySelector("img");
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || boxRef.current?.contains(target)) return;
      // Menus the box opens, such as the emoji picker, sit outside it.
      if (target.closest("[data-radix-popper-content-wrapper], [role=dialog], [role=menu], [role=listbox]")) return;
      if (isEmpty()) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && boxRef.current?.contains(document.activeElement) && isEmpty()) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (surface === "workspace") {
    return (
      <RichCommentForm
        postId={postId}
        onSuccess={onSuccess}
        workspaceSlug={workspaceSlug}
      />
    );
  }
  const avatar = (
    <Avatar className="size-6 shrink-0">
      {image ? <AvatarImage src={image} alt="" /> : null}
      <AvatarFallback className="bg-[#E8D9C4] text-[11px] font-semibold text-[#7A5A2E]">
        {getInitials(name || "You")}
      </AvatarFallback>
    </Avatar>
  );

  // The line and the box trade places: the box grows out of the line and folds back into it.
  return (
    <div className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        {open ? (
          <motion.div
            key="box"
            className="flex items-start gap-2.5"
            style={{ overflow: "hidden" }}
            initial={{ opacity: 0, height: COMPOSER_LINE }}
            animate={{ opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } }}
            exit={{ opacity: 0, height: COMPOSER_LINE, overflow: "hidden" }}
            transition={COMPOSER_EASE}
          >
            <span className="pt-2">{avatar}</span>
            <div
              ref={boxRef}
              className="min-w-0 flex-1 rounded-[10px] border border-[#E9E9E7] bg-background px-3 pb-2.5 pt-1 has-[[data-dictation=recording]]:ring-1 has-[[data-dictation=recording]]:ring-primary/50 dark:border-white/[0.09]"
            >
              <CommentForm
                postId={postId}
                onSuccess={() => {
                  onSuccess();
                  setOpen(false);
                }}
                workspaceSlug={workspaceSlug}
                surface={surface}
                placeholder="Add a comment, @ to mention a teammate…"
                autoFocus
                compact
              />
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="line"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={COMPOSER_EASE}
            className="flex w-full cursor-text items-center gap-2.5 rounded-md text-left text-sm leading-[18px] text-[#9B9A97] focus-visible:outline-2 focus-visible:outline-ring dark:text-[#7F7F7F]"
          >
            {avatar}
            Add a comment…
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

const PAGE_COMMENT_LIMIT = 3;
/** Threads added each time the end of the comments scrolls into view. */
const PAGE_COMMENT_STEP = 10;

/** The first few threads, replies folded, and more as you scroll down to them. */
function PageComments({
  comments,
  ...props
}: Omit<React.ComponentProps<typeof CommentThread>, "compact" | "initialCollapsedIds" | "parentId">) {
  const [limit, setLimit] = useState(PAGE_COMMENT_LIMIT);
  const roots = comments.filter((comment) => !comment.parentId);
  const hidden = Math.max(0, roots.length - limit);
  const shown = hidden > 0
    ? [...roots.slice(0, limit), ...comments.filter((comment) => comment.parentId)]
    : comments;
  // Replies start folded so a busy request still reads like a page.
  const [collapsed] = useState(() => comments.filter((comment) => comment.replyCount > 0 || comments.some((c) => c.parentId === comment.id)).map((comment) => comment.id));
  // A new callback after each step, so the marker checks again whether the end is still in view.
  const showMore = useCallback(() => setLimit(limit + PAGE_COMMENT_STEP), [limit]);

  return (
    <div className="flex flex-col">
      <CommentThread {...props} comments={shown} initialCollapsedIds={collapsed} compact />
      <LoadMore hasMore={hidden > 0} onLoad={showMore} className="min-h-6 py-0" />
    </div>
  );
}
