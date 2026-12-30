"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import {
  CalendarEventIcon,
  GitHubIcon,
  LoaderIcon,
} from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import type { AiSourcePost } from "../AiSourcePostItem";
import type { SourceItem } from "./sources";

/** The requests to choose from, resting just above the message box. */
export function RequestMenu({
  query,
  isLoading,
  items,
  selectedIndex,
  weekCount,
  onSelectWeek,
  onSelectPost,
  onHighlight,
}: {
  query: string;
  isLoading: boolean;
  items: SourceItem[];
  selectedIndex: number;
  weekCount: number;
  onSelectWeek: () => void;
  onSelectPost: (post: AiSourcePost) => void;
  onHighlight: (index: number) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const row = (item: SourceItem, index: number, children: ReactNode) => (
    <button
      key={item.kind === "week" ? "week" : item.post.id}
      type="button"
      role="option"
      aria-selected={index === selectedIndex}
      // Keeps the caret where it is in the message.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() =>
        item.kind === "week" ? onSelectWeek() : onSelectPost(item.post)
      }
      onMouseMove={() => onHighlight(index)}
      className={cn(
        "flex h-8 w-full shrink-0 cursor-pointer items-center gap-2.5 rounded-[8px]! px-2 text-left text-[13px] text-foreground/90",
        index === selectedIndex && "bg-muted",
      )}
    >
      {children}
    </button>
  );

  const group = (label: string, completed: boolean) => {
    const rows = items.flatMap((item, index) =>
      item.kind === "post" &&
      ((item.post.roadmapStatus || "").toLowerCase() === "completed") ===
        completed
        ? [{ item, index, post: item.post }]
        : [],
    );
    if (rows.length === 0) return null;
    return (
      <div role="group" aria-label={label} className="flex flex-col">
        <p className="px-2 pb-1 pt-2.5 text-xs text-muted-foreground">
          {label}
        </p>
        {rows.map(({ item, index, post }) =>
          row(
            item,
            index,
            <>
              <StatusIcon
                status={post.roadmapStatus || undefined}
                className="size-3.5 shrink-0"
              />
              <span className="min-w-0 flex-1 truncate">{post.title}</span>
              {post.githubUrl ? (
                <GitHubIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ) : null}
            </>,
          ),
        )}
      </div>
    );
  };

  return (
    <div
      id="changelog-feedback-picker"
      className="absolute inset-x-0 bottom-[calc(100%+0.375rem)] z-20 overflow-hidden rounded-[12px]! border border-border bg-popover shadow-xl"
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-muted-foreground">
          <LoaderIcon className="size-3.5" />
          Loading requests…
        </div>
      ) : items.length === 0 ? (
        <p className="px-3 py-6 text-xs text-muted-foreground">
          No requests match “{query}”.
        </p>
      ) : (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Requests"
          className="scrollbar-hide flex max-h-72 flex-col overflow-y-auto overscroll-contain p-1"
        >
          {items[0]?.kind === "week"
            ? row(
                items[0],
                0,
                <>
                  <CalendarEventIcon className="size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">
                    Everything completed this week
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {weekCount}
                  </span>
                </>,
              )
            : null}
          {group("Completed", true)}
          {group("In progress", false)}
        </div>
      )}
    </div>
  );
}
