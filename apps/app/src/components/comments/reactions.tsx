"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { EmojiReaction } from "@featul/api/shared/reactions";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { toast } from "sonner";
import { LikeIcon } from "@/components/global/icons";
import {
  getCommentsQueryKey,
  type CommentListResponse,
  type CommentSurface,
} from "@/lib/comment/shared";

export default function Reactions({
  commentId,
  postId,
  surface,
  reactions = [],
  variant = "button",
}: {
  commentId: string;
  postId: string;
  surface: CommentSurface;
  reactions?: EmojiReaction[];
  /** button: the bordered default. toolbar: a bare icon for the hover bar. pill: the count under a comment. */
  variant?: "button" | "toolbar" | "pill";
}) {
  const [optimistic, setOptimistic] = useState<EmojiReaction[] | null>(null);
  const busy = useRef(false);
  const queryClient = useQueryClient();
  const displayed = optimistic ?? reactions;
  const pending = optimistic !== null;

  const reaction = displayed.find((item) => item.emoji === "👍");
  const count = reaction?.count ?? 0;
  const reacted = reaction?.reacted ?? false;

  async function toggle() {
    const emoji = "👍";
    if (busy.current) return;
    busy.current = true;
    const current = reactions.find((reaction) => reaction.emoji === emoji);
    const active = !current?.reacted;
    const next = reactions.filter((reaction) => reaction.emoji !== emoji);
    const count = (current?.count ?? 0) + (active ? 1 : -1);
    if (count > 0) next.push({ emoji, count, reacted: active });
    next.sort((a, b) => a.emoji.localeCompare(b.emoji));
    setOptimistic(next);
    const queryKey = getCommentsQueryKey(postId, surface);
    try {
      await queryClient.cancelQueries({ queryKey });
      const response = await client.comment.react.$post({
        commentId,
        emoji,
        active,
      });
      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(
          error?.message || "Couldn't save your reaction. Try again.",
        );
      }
      const result = await response.json();
      queryClient.setQueryData<CommentListResponse>(queryKey, (previous) =>
        previous
          ? {
              ...previous,
              comments: previous.comments.map((comment) =>
                comment.id === commentId
                  ? { ...comment, reactions: result.reactions }
                  : comment,
              ),
            }
          : previous,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't save your reaction. Try again.",
      );
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["comments", postId] });
      setOptimistic(null);
      busy.current = false;
    }
  }

  const label = `${reacted ? "Remove thumbs-up" : "Give thumbs-up"}, ${count} ${count === 1 ? "reaction" : "reactions"}`;
  const title = reacted ? "Remove thumbs-up" : "Give thumbs-up";

  if (variant !== "button") {
    if (variant === "pill" && count === 0) return null;
    return (
      <ActionTooltip label={title}>
        <button
          type="button"
          disabled={pending}
          aria-pressed={reacted}
          aria-label={label}
          onClick={() => void toggle()}
          className={cn(
            "inline-flex cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
            variant === "toolbar"
              ? "size-[26px] rounded-[6px] hover:bg-[#37352F]/[0.06] dark:hover:bg-white/[0.07]"
              : "h-[22px] gap-[5px] rounded-full px-[7px] text-xs font-medium tabular-nums",
            variant === "toolbar" &&
              (reacted ? "text-[#2383E2]" : "text-[#787774] hover:text-[#37352F] dark:text-[#9B9B9B] dark:hover:text-[#D4D4D4]"),
            variant === "pill" &&
              (reacted
                ? "bg-[#2383E2]/[0.1] text-[#2383E2] hover:bg-[#2383E2]/[0.16] dark:bg-[#2383E2]/[0.14] dark:text-[#5BA4EC] dark:hover:bg-[#2383E2]/[0.2]"
                : "bg-[#37352F]/[0.05] text-[#787774] hover:bg-[#37352F]/[0.08] dark:bg-white/[0.05] dark:text-[#9B9B9B] dark:hover:bg-white/[0.08]"),
          )}
        >
          <LikeIcon className={variant === "toolbar" ? "size-3.5" : "size-3"} aria-hidden="true" />
          {variant === "pill" ? <span aria-hidden="true">{count}</span> : null}
        </button>
      </ActionTooltip>
    );
  }

  return (
    <ActionTooltip label={title}>
      <Button
        type="button"
        variant={reacted ? "default" : "outline"}
        size="xs"
        disabled={pending}
        aria-pressed={reacted}
        aria-label={label}
        onClick={() => void toggle()}
        className="h-8 min-w-8 gap-1.5 px-2 text-xs tabular-nums"
      >
        <LikeIcon className="size-3.5" aria-hidden="true" />
        {count > 0 && <span aria-hidden="true">{count}</span>}
      </Button>
    </ActionTooltip>
  );
}
