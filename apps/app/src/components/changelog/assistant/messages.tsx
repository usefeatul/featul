"use client";

import type { RefObject } from "react";
import { CheckCircle } from "@/components/global/icons";
import { cn } from "@featul/ui/lib/utils";
import { Marked } from "./marked";
import { Content } from "./content";
import {
  Progress,
  type AssistantActivity,
  type AssistantPhase,
} from "./progress";

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachedTitles?: string[];
  status?: "pending" | "streaming" | "error";
  phase?: AssistantPhase;
  activity?: AssistantActivity;
  startedAt?: number;
  durationMs?: number;
  suggestedTags?: string[];
  effect?: string;
};

/** Requests sent along with a message that its words do not already name. */
function unwritten(message: AssistantMessage, mentionNames?: string[]) {
  const titles = message.attachedTitles ?? [];
  if (!mentionNames) return titles;
  return titles.filter((title) => !message.content.includes(`@${title}`));
}

export function Messages({
  messages,
  bottomRef,
  onRetry,
  onUndo,
  onAnswerTags,
  mentionNames,
}: {
  messages: AssistantMessage[];
  bottomRef: RefObject<HTMLDivElement | null>;
  onRetry: (messageId: string) => void;
  /** Offered beside the last edit, while it can still be taken back. */
  onUndo?: () => void;
  /** Offered under the last suggestion, while its tags are still unanswered. */
  onAnswerTags?: (reply: string) => void;
  /** Request names to pick out where a message writes them as "@name". */
  mentionNames?: string[];
}) {
  const lastEditId = onUndo
    ? [...messages].reverse().find((message) => message.effect)?.id
    : undefined;
  const last = messages.at(-1);
  const askingId =
    onAnswerTags && last?.suggestedTags?.length ? last.id : undefined;
  return (
    <div className="space-y-5 px-4 py-5">
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn("flex", message.role === "user" && "justify-end")}
        >
          <div
            className={cn(
              "min-w-0 text-sm leading-relaxed",
              message.role === "user"
                ? "max-w-[88%] rounded-lg bg-black/5 px-3 py-2.5 dark:bg-white/[0.06]"
                : "flex-1 pt-0.5",
              message.status === "error" && "text-destructive",
            )}
          >
            {message.role === "assistant" &&
            (message.status === "pending" ||
              message.status === "streaming" ||
              (!message.status && message.activity && message.durationMs)) ? (
              <div
                className={cn(
                  message.status === "streaming" && "mb-2.5",
                  !message.status && "mb-4",
                )}
              >
                <Progress
                  phase={message.phase ?? "reading"}
                  activity={message.activity ?? "ask"}
                  durationMs={message.durationMs}
                  complete={!message.status}
                />
              </div>
            ) : null}
            {message.status === "pending" ? null : message.role ===
              "assistant" ? (
              <Content>{message.content}</Content>
            ) : (
              <span className="whitespace-pre-wrap">
                <Marked text={message.content} names={mentionNames} />
              </span>
            )}

            {unwritten(message, mentionNames).length ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {unwritten(message, mentionNames).map((title) => (
                  <span
                    key={title}
                    className="inline-flex max-w-full truncate rounded-lg bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                  >
                    @{title}
                  </span>
                ))}
              </div>
            ) : null}

            {/* The buttons below name the choice, so the chips would say it twice. */}
            {message.suggestedTags?.length && message.id !== askingId ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {message.suggestedTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-black/5 px-2 py-1 text-[11px] font-medium text-muted-foreground dark:bg-white/[0.06]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            {message.effect ? (
              <div className="mt-2 flex items-center gap-3 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {message.effect}
                </span>
                {message.id === lastEditId ? (
                  <button
                    type="button"
                    onClick={onUndo}
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    Undo
                  </button>
                ) : null}
              </div>
            ) : null}

            {message.id === askingId ? (
              <div className="mt-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onAnswerTags?.(
                      message.suggestedTags!.length === 1
                        ? "Add it"
                        : "Add them",
                    )
                  }
                  className="h-7 cursor-pointer rounded-[5px] bg-[#2383E2] px-3 text-xs font-medium text-white hover:bg-[#0077D4]"
                >
                  {message.suggestedTags!.length === 1
                    ? "Add it"
                    : message.suggestedTags!.length === 2
                      ? "Add both"
                      : "Add all"}
                </button>
                <button
                  type="button"
                  onClick={() => onAnswerTags?.("Not now")}
                  className="h-7 cursor-pointer rounded-[5px] border border-border px-3 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/[0.06]"
                >
                  Not now
                </button>
              </div>
            ) : null}

            {message.status === "error" ? (
              <button
                type="button"
                className="mt-2 block text-xs font-medium underline underline-offset-2"
                onClick={() => onRetry(message.id)}
              >
                Try again
              </button>
            ) : null}
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
