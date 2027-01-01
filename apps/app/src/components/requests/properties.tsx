"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { toast } from "sonner";
import { readApiErrorMessage } from "@/hooks/postApiError";
import VisibilityPicker from "./meta/VisibilityPicker";
import BoardPicker from "./meta/BoardPicker";
import StatusPicker from "./meta/StatusPicker";
import FlagsPicker from "./meta/FlagsPicker";
import TagsPicker from "./meta/TagsPicker";
import StatusIcon from "./StatusIcon";
import type { PostSource, RequestDetailData } from "@/types/request";
import { RequestFlagReadout } from "@/components/global/flag-visuals";
import { DomainIcon, TagIcon } from "@/components/global/icons";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import BoardDot from "@/components/global/BoardDot";

export type PropertiesProps = { post: RequestDetailData; workspaceSlug: string; readonly?: boolean };

export const SOURCE_LABELS: Record<PostSource, string> = {
  board: "board",
  widget: "widget",
  csv: "CSV",
  canny: "Canny",
  nolt: "Nolt",
  productboard: "ProductBoard",
};

// Fixed to UTC so the server and the browser print the same day.
export const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const itemClass = "inline-flex min-w-0 items-center gap-1.5";
const triggerClass = `${itemClass} -mx-1 cursor-pointer rounded-md px-1 transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-white/5`;

/** Who can see a post, saved before the new value shows. */
export function usePostVisibility(postId: string, initial: boolean, onSaved?: (isPrivate: boolean) => void) {
  const queryClient = useQueryClient();
  const [isPrivate, setIsPrivate] = useState(initial);
  const [saving, setSaving] = useState(false);

  // Only show the new value once it is saved, so the label never claims a post is hidden when it isn't.
  const setVisibility = async (next: boolean) => {
    if (saving || next === isPrivate) return;
    setSaving(true);
    try {
      const res = await client.board.updatePostMeta.$post({ postId, isPrivate: next });
      if (!res.ok) {
        toast.error(await readApiErrorMessage(res, "Couldn't change who can see this post"));
        return;
      }
      setIsPrivate(next);
      onSaved?.(next);
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] });
      toast.success(next ? "Only your team can see this post now" : "This post is on your public portal now");
    } catch {
      toast.error("Couldn't change who can see this post");
    } finally {
      setSaving(false);
    }
  };

  return { isPrivate, saving, setVisibility };
}

/** The line under the author: date, board, who can see it, and tags. */
export function RequestMeta({ post, workspaceSlug, readonly }: PropertiesProps) {
  const timeLabel = useTimeLabel();
  const canEdit = !readonly;
  const [board, setBoard] = useState({
    name: post.boardName,
    slug: post.boardSlug,
    isPublic: post.boardIsPublic,
    isVisible: post.boardIsVisible,
  });
  const [tags, setTags] = useState(post.tags || []);
  const publishedAt = post.publishedAt ?? post.createdAt;
  const { isPrivate, saving, setVisibility } = usePostVisibility(post.id, Boolean(post.isPrivate));
  const boardPublic = board.isPublic !== false && board.isVisible !== false;
  const everyone = boardPublic && !isPrivate;

  const visibilityLabel = (
    <>
      {everyone ? (
        <DomainIcon className="size-3.5 shrink-0 text-muted-foreground" />
      ) : (
        <WorkspaceMark slug={workspaceSlug} className="size-3.5" />
      )}
      {everyone ? "Everyone" : "Team only"}
    </>
  );

  const boardLabel = (
    <>
      <BoardDot boardSlug={board.slug} className="size-2" />
      <span className="truncate">{board.name}</span>
    </>
  );
  const tagLabel = (
    <>
      <TagIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{tags.length > 0 ? tags.map((tag) => tag.name).join(", ") : "Add tags"}</span>
    </>
  );

  return (
    <div aria-label="Request details" className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-foreground/85">
      <time dateTime={publishedAt} title={timeLabel(publishedAt)} className="text-muted-foreground" suppressHydrationWarning>
        {dateFormat.format(new Date(publishedAt))}
        {post.source && post.source !== "board" ? ` · via ${SOURCE_LABELS[post.source]}` : ""}
      </time>
      {canEdit ? (
        <BoardPicker
          postId={post.id}
          workspaceSlug={workspaceSlug}
          value={board}
          onChange={(next) => setBoard((current) => ({ ...current, ...next }))}
          trigger={<button type="button" className={triggerClass}>{boardLabel}</button>}
        />
      ) : (
        <span className={itemClass}>{boardLabel}</span>
      )}
      {canEdit ? (
        <VisibilityPicker
          workspaceSlug={workspaceSlug}
          isPrivate={isPrivate}
          boardPublic={boardPublic}
          onSelect={setVisibility}
          trigger={
            <button type="button" aria-label={`Visibility: ${everyone ? "Everyone" : "Team only"}`} disabled={saving} className={triggerClass}>
              {visibilityLabel}
            </button>
          }
        />
      ) : (
        <span className={itemClass} title={everyone ? "Anyone can see this post" : "Only your team can see this post"}>
          {visibilityLabel}
        </span>
      )}
      {canEdit ? (
        <TagsPicker
          workspaceSlug={workspaceSlug}
          postId={post.id}
          value={tags}
          onChange={setTags}
          trigger={<button type="button" aria-label="Manage tags" className={`${triggerClass} max-w-full`}>{tagLabel}</button>}
        />
      ) : tags.length > 0 ? (
        <span className={itemClass}>{tagLabel}</span>
      ) : null}
    </div>
  );
}

/** Flags and status, at the end of the vote row. */
export function RequestControls({ post, readonly }: Omit<PropertiesProps, "workspaceSlug">) {
  const canEdit = !readonly;
  const [meta, setMeta] = useState({ roadmapStatus: post.roadmapStatus || undefined, isPinned: !!post.isPinned, isLocked: !!post.isLocked, isFeatured: !!post.isFeatured });

  return canEdit ? (
    <>
      <FlagsPicker postId={post.id} value={meta} onChange={(value) => setMeta((current) => ({ ...current, ...value }))} iconOnly />
      <StatusPicker postId={post.id} value={meta.roadmapStatus} onChange={(value) => setMeta((current) => ({ ...current, roadmapStatus: value }))} />
    </>
  ) : (
    <>
      <RequestFlagReadout flags={meta} className="flex items-center gap-2" />
      <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black/5 px-2.5 text-xs font-medium capitalize dark:bg-white/5">
        <StatusIcon status={meta.roadmapStatus || "pending"} className="size-4" />
        {meta.roadmapStatus || "Pending"}
      </span>
    </>
  );
}
