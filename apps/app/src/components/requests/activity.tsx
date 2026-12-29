"use client";

import { useEffect, useState } from "react";
import { useSession } from "@featul/auth/client";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import { Button } from "@featul/ui/components/button";
import { Illustration } from "@featul/ui/components/illustration";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { Switch } from "@featul/ui/components/switch";
import { cn } from "@featul/ui/lib/utils";
import CommentItem from "@/components/comments/CommentItem";
import CommentThread from "@/components/comments/CommentThread";
import type { DiscussionData } from "@/components/comments/CommentList";
import {
  CommentsIcon,
  FilterIcon,
  LockIcon,
  MoreHorizontal,
} from "@/components/global/icons";
import type { usePostActivity } from "@/hooks/usePostActivity";
import type { CommentSurface } from "@/lib/comment/shared";
import {
  buildTimeline,
  threadReplies,
  type TimelineEntry,
  type TimelineFilter,
} from "@/lib/request/timeline";
import type { CommentData } from "@/types/comment";
import type { MergedRequestSummary } from "@/types/request";
import { getInitials } from "@/utils/user";
import EventRow, { TimelineRow } from "./changes";
import { EmptyNote } from "./page/empty";
import { EmptyActivityIcon } from "./page/icons";

const SHOW_ALL_KEY = "featul:activity:show-all";

const filters: { value: TimelineFilter; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "comments", label: "Comments" },
  { value: "internal", label: "Internal notes" },
  { value: "changes", label: "Changes" },
];

function useShowAll() {
  const [showAll, setShowAll] = useState(true);
  useEffect(() => {
    setShowAll(window.localStorage.getItem(SHOW_ALL_KEY) !== "false");
  }, []);
  const change = (next: boolean) => {
    setShowAll(next);
    window.localStorage.setItem(SHOW_ALL_KEY, String(next));
  };
  return [showAll, change] as const;
}

function FilterMenu({
  value,
  onChange,
}: {
  value: TimelineFilter;
  onChange: (value: TimelineFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Filter activity"
          title="Filter activity"
          className={cn(
            "size-8 bg-card",
            value !== "all" &&
              "border-primary/40 bg-primary/10 text-primary dark:bg-primary/20",
          )}
        >
          <FilterIcon className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent list align="end">
        <PopoverList role="group" aria-label="Filter activity">
          {filters.map((filter) => (
            <PopoverListItem
              key={filter.value}
              type="button"
              aria-pressed={filter.value === value}
              className={cn(
                "text-sm",
                filter.value === value && "bg-muted/60 dark:bg-muted/40",
              )}
              onClick={() => {
                onChange(filter.value);
                setOpen(false);
              }}
            >
              {filter.label}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

type CommentProps = DiscussionData & {
  postId: string;
  workspaceSlug?: string;
  surface: CommentSurface;
  initialCollapsedIds?: string[];
  viewerName?: string;
};

/** A comment on the timeline; its replies stay folded until asked for. */
function CommentEntry({
  comment,
  comments,
  currentUserId,
  refetch,
  postId,
  workspaceSlug,
  surface,
  initialCollapsedIds,
  viewerName,
}: CommentProps & { comment: CommentData }) {
  const [showReplies, setShowReplies] = useState(false);
  const replies = threadReplies(comments, comment.id);
  const people = [
    ...new Map(replies.map((reply) => [reply.authorName, reply])).values(),
  ].slice(0, 3);

  return (
    <TimelineRow
      badge={
        comment.isInternal ? (
          <LockIcon className="size-3.5 text-amber-500" />
        ) : (
          <CommentsIcon className="size-3.5 text-primary" />
        )
      }
    >
      <CommentItem
        variant="timeline"
        viewerName={viewerName}
        comment={comment}
        currentUserId={currentUserId}
        onUpdate={refetch}
        onReplySuccess={() => {
          refetch();
          setShowReplies(true);
        }}
        workspaceSlug={workspaceSlug}
        surface={surface}
      />
      {replies.length > 0 ? (
        <>
          <div className="mt-2 flex items-center gap-2 pl-3.5">
            <span
              aria-hidden
              className="-mt-2 h-3 w-3 rounded-bl-md border-b border-l border-border"
            />
            <span className="flex -space-x-1.5">
              {people.map((reply) => (
                <Avatar
                  key={reply.id}
                  className="size-[18px] ring-2 ring-background"
                >
                  <AvatarImage src={reply.authorImage} alt="" />
                  <AvatarFallback className="text-[8px]">
                    {getInitials(reply.authorName)}
                  </AvatarFallback>
                </Avatar>
              ))}
            </span>
            <button
              type="button"
              aria-expanded={showReplies}
              onClick={() => setShowReplies((open) => !open)}
              className="cursor-pointer text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {showReplies
                ? "Hide replies"
                : `View ${replies.length} ${replies.length === 1 ? "reply" : "replies"}`}
            </button>
          </div>
          {showReplies ? (
            <CommentThread
              postId={postId}
              parentId={comment.id}
              comments={comments}
              currentUserId={currentUserId}
              onUpdate={refetch}
              workspaceSlug={workspaceSlug}
              surface={surface}
              initialCollapsedIds={initialCollapsedIds}
            />
          ) : null}
        </>
      ) : null}
    </TimelineRow>
  );
}

function MoreRow({
  children,
  disabled,
  onClick,
}: {
  children: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <TimelineRow
      badge={<MoreHorizontal className="size-3.5 text-muted-foreground" />}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="h-7 cursor-pointer text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
      >
        {children}
      </button>
    </TimelineRow>
  );
}

/** Sits close to the next row when both are minor edits. */
function isQuiet(entry: TimelineEntry | undefined) {
  if (entry?.type !== "event") return false;
  const kind = entry.change?.kind ?? entry.item.kind;
  return kind !== "status" && kind !== "merge" && kind !== "created";
}

export default function Activity({
  activity,
  mergedSources,
  allowComments = true,
  variant = "timeline",
  ...props
}: Omit<CommentProps, "viewerName"> & {
  activity: ReturnType<typeof usePostActivity>;
  mergedSources?: MergedRequestSummary[];
  allowComments?: boolean;
  /** `page` lists changes only, under a plain heading, for the request page's own Activity section. */
  variant?: "timeline" | "page";
}) {
  const { data: session } = useSession();
  const page = variant === "page";
  const [chosenFilter, setFilter] = useState<TimelineFilter>("all");
  const filter: TimelineFilter = page ? "changes" : chosenFilter;
  const [showAll, setShowAll] = useShowAll();
  const [showEarlier, setShowEarlier] = useState(false);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = activity;
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  const commentCount = props.comments.length;
  const entries = buildTimeline({
    comments: props.comments,
    items,
    hasMoreItems: Boolean(hasNextPage),
    filter,
    showAll,
    showEarlier,
  });
  const more = hasNextPage && filter !== "comments" && filter !== "internal";

  return (
    <section aria-label="Activity" className={page ? undefined : "pt-3"}>
      {page ? (
        <h2 className="pb-3 text-xl font-semibold leading-7 tracking-[-0.01em] text-[#37352F] dark:text-[#D4D4D4]">
          Activity
        </h2>
      ) : (
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <h2 className="flex items-baseline gap-2 text-base font-semibold tracking-tight text-foreground">
          Activity
          {allowComments && (
            <span className="font-mono text-xs font-normal tracking-normal text-muted-foreground">
              {commentCount} {commentCount === 1 ? "comment" : "comments"}
            </span>
          )}
        </h2>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
            Show all activity
            <Switch size="sm" checked={showAll} onCheckedChange={setShowAll} />
          </label>
          <FilterMenu value={filter} onChange={setFilter} />
        </div>
      </div>
      )}

      {isError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 text-sm text-muted-foreground"
        >
          Couldn’t load activity.
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {entries.length > 0 ? (
        <ol className="relative">
          <span
            aria-hidden
            className="absolute bottom-6 left-[13.5px] top-3 w-px bg-border"
          />
          {entries.map((entry, index) => {
            if (entry.type === "comment")
              return (
                <CommentEntry
                  key={entry.id}
                  {...props}
                  viewerName={session?.user?.name ?? undefined}
                  comment={entry.comment}
                />
              );
            if (entry.type === "earlier")
              return (
                <MoreRow key={entry.id} onClick={() => setShowEarlier(true)}>
                  {`Show ${entry.count} earlier comments`}
                </MoreRow>
              );
            return (
              <EventRow
                key={entry.id}
                item={entry.item}
                change={entry.change}
                tight={isQuiet(entry) && isQuiet(entries[index + 1])}
                mergedSources={mergedSources}
                workspaceSlug={props.workspaceSlug}
              />
            );
          })}
          {more && (
            <MoreRow
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              Show older activity
            </MoreRow>
          )}
        </ol>
      ) : isPending ? null : page ? (
        <EmptyNote icon={EmptyActivityIcon} className="h-9">
          No changes yet
        </EmptyNote>
      ) : (
        <div className="flex flex-col items-center py-8 text-center text-sm text-muted-foreground">
          <Illustration name="activity" className="mb-3" />
          {filter === "all"
            ? "No activity yet. Updates to this request will appear here."
            : "Nothing to show for this filter."}
        </div>
      )}

    </section>
  );
}
