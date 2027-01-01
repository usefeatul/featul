"use client";

import { useState } from "react";
import { format } from "date-fns";
import type { ActivityChange } from "@featul/api/activity/details";
import type { PostActivityItem } from "@featul/api/activity/post";
import { cn } from "@featul/ui/lib/utils";
import { Heading } from "@/components/global/peek/blocks";
import { useInBrowser } from "@/hooks/useInBrowser";
import { usePostActivity } from "@/hooks/usePostActivity";
import type { FeedIcon, FeedTone } from "@/lib/member/feed";
import { LogDay, LogRow } from "@/components/members/ActivityFeed";
import { buildTimeline } from "@/lib/request/timeline";
import type { InitialActivity } from "@/types/activity";
import type { MergedRequestSummary } from "@/types/request";
import { sentence, TextDiff } from "../changes";
import { notion } from "./notion";
import { UnmergeTrigger } from "../Unmerge";

/** How many changes show before asking for the rest. */
const SHOWN = 5;

/** The member log's icon and colour for each kind of change, so both logs read alike. */
function look(item: PostActivityItem, change?: ActivityChange): { tone: FeedTone; icon: FeedIcon } {
  const kind = change?.kind ?? item.kind;
  if (kind === "created") return { tone: "green", icon: "plus" };
  if (kind === "merge" || kind === "unmerge" || kind === "status" || kind === "board") return { tone: "purple", icon: "status" };
  if (kind === "tags") return { tone: "yellow", icon: "tag" };
  return { tone: "gray", icon: "edit" };
}

function ActivityRow({ item, change, merged, canUnmerge }: { item: PostActivityItem; change?: ActivityChange; merged?: MergedRequestSummary[]; canUnmerge?: boolean }) {
  const [showDiff, setShowDiff] = useState(false);
  const diff = change?.kind === "title" || change?.kind === "content" ? change : null;
  // Which request was merged in, by name.
  const source =
    change?.kind === "merge" ? merged?.find((entry) => entry.id === change.sourceId)?.title ?? change.title : change?.kind === "unmerge" ? change.title : null;
  const { tone, icon } = look(item, change);
  // A merge that still stands can be put back from here.
  const live = change?.kind === "merge" && canUnmerge ? merged?.find((entry) => entry.id === change.sourceId) : undefined;

  return (
    <LogRow
      tone={tone}
      icon={icon}
      time={new Date(item.createdAt)}
      below={diff && showDiff ? <TextDiff before={diff.before} after={diff.after} /> : null}
    >
      <span className={cn("font-medium", notion.text)}>{item.actor.name}</span> {sentence(item, change)}
      {source ? <span className={cn("font-medium", notion.text)}>: {source}</span> : null}
      {live ? (
        <UnmergeTrigger postId={live.id}>
          {({ onOpen, onPrefetch }) => (
            <button
              type="button"
              onClick={onOpen}
              onPointerEnter={onPrefetch}
              onFocus={onPrefetch}
              className={cn("ml-2 cursor-pointer text-xs whitespace-nowrap", notion.link)}
            >
              Unmerge
            </button>
          )}
        </UnmergeTrigger>
      ) : null}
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
    </LogRow>
  );
}

/** The request's history as the member log shows it: a day at a time, an icon and a sentence each. Comments sit above the description. */
export default function PageActivity({
  postId,
  initialActivity,
  mergedSources,
  canUnmerge,
}: {
  postId: string;
  initialActivity?: InitialActivity;
  mergedSources?: MergedRequestSummary[];
  /** Merge entries that still stand get an Unmerge link. */
  canUnmerge?: boolean;
}) {
  const { data, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = usePostActivity(postId, "workspace", initialActivity);
  const [all, setAll] = useState(false);
  const inBrowser = useInBrowser();
  const events = buildTimeline({
    comments: [],
    items: data?.pages.flatMap((page) => page.items) ?? [],
    hasMoreItems: Boolean(hasNextPage),
    filter: "changes",
    showAll: true,
    showEarlier: false,
  }).flatMap((entry) => (entry.type === "event" ? [entry] : []));
  // Days and clock times are the reader's own.
  if (!inBrowser || (events.length === 0 && !isError)) return null;

  const shown = all ? events : events.slice(0, SHOWN);
  const more = events.length > shown.length || Boolean(hasNextPage);
  const days: { key: string; events: typeof shown }[] = [];
  for (const event of shown) {
    const key = format(new Date(event.item.createdAt), "yyyy-MM-dd");
    const last = days[days.length - 1];
    if (last?.key === key) last.events.push(event);
    else days.push({ key, events: [event] });
  }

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
      <div>
        {days.map((day, index) => (
          <LogDay
            key={day.key}
            date={new Date(day.events[0]!.item.createdAt)}
            // A last day that may run on into older activity has no count to give.
            count={more && index === days.length - 1 ? undefined : day.events.length}
            compact
          >
            {day.events.map(({ id, item, change }) => (
              <ActivityRow key={id} item={item} change={change} merged={mergedSources} canUnmerge={canUnmerge} />
            ))}
          </LogDay>
        ))}
      </div>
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
