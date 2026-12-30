"use client";

import React from "react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { LikeIcon, UpgradeIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { BarTip } from "@/components/requests/page/RequestBar";
import { useCommentSubmit } from "@/hooks/useCommentSubmit";
import { getInitials } from "@/utils/user";
import type { NotificationItem } from "@/components/subdomain/NotificationsPanel";

export type InboxViewer = { name?: string | null; image?: string | null };

/** The 👍 on the comment that mentioned you. */
export function InboxLike({
  item,
  onToggle,
}: {
  item: NotificationItem;
  onToggle: () => void;
}) {
  const count = item.likes ?? 0;
  return (
    <BarTip label={item.liked ? "Remove like" : "Like"}>
      <button
        type="button"
        aria-pressed={Boolean(item.liked)}
        aria-label={item.liked ? "Remove like" : "Like this comment"}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        className={cn(
          "inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs font-medium tabular-nums transition-colors",
          item.liked
            ? "border-[#2383E2]/40 bg-[#2383E2]/10 text-[#2383E2] dark:border-[#529CCA]/40 dark:bg-[#529CCA]/15 dark:text-[#7EB6DC]"
            : cn(
                "border-black/10 dark:border-white/10",
                notion.label,
                notion.hover,
              ),
        )}
      >
        <LikeIcon className="size-3.5" />
        {count > 0 ? count : null}
      </button>
    </BarTip>
  );
}

/** A reply box under the mention, posted into the same thread. */
export function InboxReply({
  item,
  viewer,
  onDone,
}: {
  item: NotificationItem;
  viewer?: InboxViewer;
  onDone: () => void;
}) {
  const [text, setText] = React.useState("");
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const { handleSubmit, isPending } = useCommentSubmit({
    postId: item.postId ?? "",
    parentId: item.commentId,
    surface: "workspace",
    resetForm: () => setText(""),
    onSuccess: onDone,
  });

  React.useEffect(() => ref.current?.focus(), []);
  // Grow with the text, up to a few lines.
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  const send = (event: React.FormEvent) => {
    if (!text.trim() || isPending) return;
    void handleSubmit(event, text.trim(), null, false);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send(event);
      }}
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "flex items-end gap-2 rounded-lg border px-2 py-1.5",
        "border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.03]",
        "focus-within:border-black/20 dark:focus-within:border-white/20",
      )}
    >
      <Avatar className="mb-0.5 size-5 shrink-0">
        <AvatarImage src={viewer?.image ?? ""} alt="" />
        <AvatarFallback className="text-[9px] font-semibold">
          {getInitials(viewer?.name || "You")}
        </AvatarFallback>
      </Avatar>
      <textarea
        ref={ref}
        rows={1}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            send(event);
          }
          if (event.key === "Escape") {
            event.stopPropagation();
            onDone();
          }
        }}
        placeholder={`Reply to ${item.authorName?.split(" ")[0] || "them"}…`}
        aria-label="Reply"
        disabled={isPending}
        className={cn(
          "min-h-5 flex-1 resize-none bg-transparent py-0.5 text-sm leading-5 outline-none",
          notion.text,
          "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
        )}
      />
      <BarTip label="Send reply" shortcut="↵">
        <button
          type="submit"
          aria-label="Send reply"
          aria-disabled={!text.trim() || isPending}
          className={cn(
            "mb-px flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
            text.trim()
              ? "text-[#2383E2] dark:text-[#529CCA]"
              : cn("cursor-default", notion.faint),
          )}
        >
          <UpgradeIcon className="size-[22px]" />
        </button>
      </BarTip>
    </form>
  );
}
