"use client";

import { useState } from "react";
import type { ActivityChange } from "@featul/api/activity/details";
import type { PostActivityItem } from "@featul/api/activity/post";
import { cn } from "@featul/ui/lib/utils";
import { Heading } from "@/components/global/peek/blocks";
import { usePostActivity } from "@/hooks/usePostActivity";
import { buildTimeline } from "@/lib/request/timeline";
import { relativeTime } from "@/lib/time";
import type { InitialActivity } from "@/types/activity";
import type { MergedRequestSummary } from "@/types/request";
import { sentence, TextDiff } from "../changes";
import { FLAG_COLOR, STATUS_COLOR, notion, notionChip, tagColor, type NotionColor } from "./notion";

/** How many changes show before asking for the rest. */
const SHOWN = 5;

function dotColor(item: PostActivityItem, change?: ActivityChange): NotionColor {
  const kind = change?.kind ?? item.kind;
  if (change?.kind === "status") return STATUS_COLOR[change.after as keyof typeof STATUS_COLOR] ?? "gray";
  if (change?.kind === "pinned" || change?.kind === "featured" || change?.kind === "locked") return FLAG_COLOR[change.kind];
  if (change?.kind === "tags") {
    const tag = change.added[0] ?? change.removed[0];
    return tag ? tagColor(tag.slug || tag.name) : "gray";
  }
  if (kind === "created") return "green";
  if (kind === "merge") return "purple";
  return "gray";
}

function ActivityRow({ item, change, merged }: { item: PostActivityItem; change?: ActivityChange; merged?: MergedRequestSummary[] }) {
  const [showDiff, setShowDiff] = useState(false);
  const diff = change?.kind === "title" || change?.kind === "content" ? change : null;
  // Which request was merged in, by name.
  const source = change?.kind === "merge" ? merged?.find((entry) => entry.id === change.sourceId)?.title ?? change.title : null;

  return (
    <li className="flex gap-2.5 py-1">
      <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-[50%]", notionChip[dotColor(item, change)].dot)} />
      <div className="min-w-0 flex-1">
        <p className={cn("m-0 text-sm leading-5 wrap-break-word", notion.label)}>
          <span className={cn("font-medium", notion.text)}>{item.actor.name}</span> {sentence(item, change)}
          {source ? <span className={cn("font-medium", notion.text)}>: {source}</span> : null}{" "}
          <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()} className={cn("text-xs whitespace-nowrap", notion.faint)} suppressHydrationWarning>
            · {relativeTime(item.createdAt)}
          </time>
          {diff ? (
            <button
              type="button"
              aria-expanded={showDiff}
              onClick={() => setShowDiff((open) => !open)}
              className={cn("ml-2 cursor-pointer text-xs whitespace-nowrap", notion.link)}
            >
              {showDiff ? "Hide changes" : "View changes"}
            </button>
          ) : null}
        </p>
        {diff && showDiff ? <TextDiff before={diff.before} after={diff.after} /> : null}
      </div>
    </li>
  );
}

/** The request's history: a coloured dot and a sentence each. Comments sit above the description. */
export default function PageActivity({
  postId,
  initialActivity,
  mergedSources,
}: {
  postId: string;
  initialActivity?: InitialActivity;
  mergedSources?: MergedRequestSummary[];
}) {
  const { data, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = usePostActivity(postId, "workspace", initialActivity);
  const [all, setAll] = useState(false);
  const events = buildTimeline({
    comments: [],
    items: data?.pages.flatMap((page) => page.items) ?? [],
    hasMoreItems: Boolean(hasNextPage),
    filter: "changes",
    showAll: true,
    showEarlier: false,
  }).flatMap((entry) => (entry.type === "event" ? [entry] : []));
  if (events.length === 0 && !isError) return null;

  const shown = all ? events : events.slice(0, SHOWN);
  const more = events.length > shown.length || Boolean(hasNextPage);

  return (
    <section aria-label="Activity" className="flex flex-col gap-1.5">
      <Heading>Activity</Heading>
      {isError ? (
        <p role="alert" className={cn("m-0 text-sm", notion.label)}>
          Couldn’t load activity.{" "}
          <button type="button" onClick={() => void refetch()} className={cn("cursor-pointer", notion.link)}>
            Try again
          </button>
        </p>
      ) : null}
      <ul className="m-0 list-none p-0">
        {shown.map(({ id, item, change }) => (
          <ActivityRow key={id} item={item} change={change} merged={mergedSources} />
        ))}
      </ul>
      {more ? (
        <button
          type="button"
          disabled={isFetchingNextPage}
          onClick={() => {
            if (all || events.length <= SHOWN) void fetchNextPage();
            setAll(true);
          }}
          className={cn("w-fit cursor-pointer text-sm disabled:opacity-50", notion.faint)}
        >
          Show older activity
        </button>
      ) : null}
    </section>
  );
}
