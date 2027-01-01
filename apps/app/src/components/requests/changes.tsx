"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { ActivityChange } from "@featul/api/activity/details";
import type { PostActivityItem } from "@featul/api/activity/post";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import { flatCardClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import {
  BoardIcon,
  Clock,
  EditIcon,
  ImageIcon,
  LockIcon,
  MergeIcon,
  PinIcon,
  PlusIcon,
  StarIcon,
  TagIcon,
} from "@/components/global/icons";
import { statusLabel } from "@/lib/roadmap";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import type { MergedRequestSummary } from "@/types/request";
import { getInitials } from "@/utils/user";
import StatusIcon from "./StatusIcon";
import { FLAG_COLOR, notionIcon, tagColor } from "./page/notion";

const icons = {
  created: PlusIcon,
  updated: EditIcon,
  status: EditIcon,
  title: EditIcon,
  content: EditIcon,
  board: BoardIcon,
  tags: TagIcon,
  pinned: PinIcon,
  locked: LockIcon,
  featured: StarIcon,
  private: LockIcon,
  snooze: Clock,
  merge: MergeIcon,
  unmerge: MergeIcon,
  images: ImageIcon,
};

const tints: Record<string, string> = {
  pending: "bg-[#CECA8C]/40 dark:bg-[#8C8A36]/30",
  review: "bg-[#A8C8F9]/40 dark:bg-[#4A86F0]/25",
  planned: "bg-[#DCDCDE]/60 dark:bg-white/10",
  progress: "bg-[#F4C778]/40 dark:bg-[#C39116]/30",
  completed: "bg-[#B2D4A6]/40 dark:bg-[#4CAD3A]/25",
  closed: "bg-[#F1BDBA]/40 dark:bg-[#CF5450]/25",
};

/** One step of the timeline: a badge on the line, then whatever happened. */
export function TimelineRow({
  badge,
  quiet = false,
  tight = false,
  children,
}: {
  badge: ReactNode;
  /** Small unframed icon, for minor edits. */
  quiet?: boolean;
  /** Sits close to the row below. */
  tight?: boolean;
  children: ReactNode;
}) {
  return (
    <li className={cn("flex items-start gap-3", tight ? "pb-1.5" : "pb-5")}>
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
        <span
          aria-hidden
          className={cn(
            "flex items-center justify-center rounded-[50%]",
            quiet
              ? "size-5.5 bg-background text-muted-foreground"
              : "size-7 border border-border bg-card",
          )}
        >
          {badge}
        </span>
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

function Strong({ children }: { children: ReactNode }) {
  return <span className="font-medium text-foreground">{children}</span>;
}

function StatusChip({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-lg pl-1.5 pr-2 text-xs font-medium text-foreground",
        tints[status] ?? "bg-muted",
      )}
    >
      <StatusIcon status={status} className="size-3" />
      {statusLabel(status)}
    </span>
  );
}

/** The icon takes the colour of what changed: the flag's chip, or the tag's. */
function iconTint(change?: ActivityChange): string | undefined {
  if (!change) return undefined;
  if (change.kind === "pinned" || change.kind === "featured" || change.kind === "locked") {
    return change.enabled ? notionIcon[FLAG_COLOR[change.kind]] : undefined;
  }
  if (change.kind === "tags") {
    const tag = change.added[0] ?? change.removed[0];
    return tag ? notionIcon[tagColor(tag.slug || tag.name)] : undefined;
  }
  return undefined;
}

function names(tags: { name: string }[]) {
  return tags.map((tag, i) => (
    <span key={`${tag.name}-${i}`}>
      {i > 0 ? (i === tags.length - 1 ? " and " : ", ") : null}
      <Strong>{tag.name}</Strong>
    </span>
  ));
}

const toggled = {
  pinned: ["pinned this request", "unpinned this request"],
  locked: ["locked this request", "unlocked this request"],
  featured: ["featured this request", "removed this from featured"],
  private: ["made this request private", "made this request public"],
} as const;

/** What happened, in words that follow the person's name. */
export function sentence(item: PostActivityItem, change?: ActivityChange): ReactNode {
  if (!change) {
    if (item.kind === "created") return "created this request";
    if (item.kind === "merge") return "merged a request into this one";
    if (item.kind === "unmerge") return "unmerged a request from this one";
    return item.description.replace(/\bpost\b/g, "request");
  }
  switch (change.kind) {
    case "status":
      return (
        <>
          moved this from <StatusChip status={change.before} /> to{" "}
          <StatusChip status={change.after} />
        </>
      );
    case "board":
      return (
        <>
          moved this from <Strong>{change.before}</Strong> to{" "}
          <Strong>{change.after}</Strong>
        </>
      );
    case "title":
      return "renamed this request";
    case "content":
      return "edited the description";
    case "tags":
      return (
        <>
          {change.added.length > 0 && (
            <>
              added the {change.added.length === 1 ? "tag" : "tags"}{" "}
              {names(change.added)}
            </>
          )}
          {change.added.length > 0 && change.removed.length > 0 && " and "}
          {change.removed.length > 0 && (
            <>
              removed the {change.removed.length === 1 ? "tag" : "tags"}{" "}
              {names(change.removed)}
            </>
          )}
        </>
      );
    case "pinned":
    case "locked":
    case "featured":
    case "private":
      return toggled[change.kind][change.enabled ? 0 : 1];
    case "snooze":
      return change.until ? (
        <>
          snoozed this until{" "}
          <time dateTime={change.until}>
            {new Date(change.until).toLocaleString()}
          </time>
        </>
      ) : (
        "removed the snooze"
      );
    case "merge":
      return "merged a request into this one";
    case "unmerge":
      return "unmerged a request from this one";
    case "images":
      return [
        change.added
          ? `added ${change.added} image${change.added === 1 ? "" : "s"}`
          : "",
        change.removed
          ? `removed ${change.removed} image${change.removed === 1 ? "" : "s"}`
          : "",
      ]
        .filter(Boolean)
        .join(" and ");
  }
}

export function TextDiff({ before, after }: { before: string; after: string }) {
  return (
    <div className={cn("mt-2 space-y-3 px-3.5 py-2.5 text-xs leading-6", flatCardClass)}>
      {[
        ["Before", before],
        ["After", after],
      ].map(([label, value]) => (
        <div key={label} className="min-w-0">
          <div className="text-muted-foreground">{label}</div>
          <p
            className={cn(
              "max-h-48 overflow-y-auto whitespace-pre-wrap wrap-break-word",
              label === "Before" && "text-muted-foreground",
            )}
          >
            {value || <span className="italic">Empty</span>}
          </p>
        </div>
      ))}
    </div>
  );
}

/** The merged request, drawn as the top card of a small stack. */
function MergedCard({
  title,
  source,
  workspaceSlug,
}: {
  title: string;
  source?: MergedRequestSummary;
  workspaceSlug?: string;
}) {
  return (
    <div className="mt-2">
      <div className={cn("relative z-[1] flex min-h-11 items-center gap-2.5 px-3.5 py-2", flatCardClass)}>
        {source?.roadmapStatus ? (
          <StatusIcon status={source.roadmapStatus} className="size-4 shrink-0" />
        ) : (
          <MergeIcon className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {title}
        </span>
        {source && workspaceSlug ? (
          <Link
            href={`/workspaces/${workspaceSlug}/requests/${source.slug}`}
            className="shrink-0 text-xs font-medium text-primary hover:underline"
          >
            Open
          </Link>
        ) : null}
      </div>
      <div
        aria-hidden
        className="mx-3 h-1.5 rounded-b-lg border border-t-0 border-[#37352F]/[0.07] bg-[#EDEDEB] dark:border-white/[0.07] dark:bg-[#242424]"
      />
    </div>
  );
}

export default function EventRow({
  item,
  change,
  tight,
  mergedSources,
  workspaceSlug,
}: {
  item: PostActivityItem;
  change?: ActivityChange;
  tight?: boolean;
  mergedSources?: MergedRequestSummary[];
  workspaceSlug?: string;
}) {
  const timeLabel = useTimeLabel();
  const [showDiff, setShowDiff] = useState(false);
  const kind = change?.kind ?? item.kind;
  const major = kind === "status" || kind === "merge" || kind === "unmerge" || kind === "created";
  const Icon = icons[kind] ?? EditIcon;
  const diff =
    change?.kind === "title" || change?.kind === "content" ? change : null;

  return (
    <TimelineRow
      quiet={!major}
      tight={tight}
      badge={
        change?.kind === "status" ? (
          <StatusIcon status={change.after} className="size-4" />
        ) : (
          <Icon
            className={cn(
              "size-3.5",
              iconTint(change),
              kind === "merge" && "text-violet-500",
              major && kind !== "merge" && "text-muted-foreground",
            )}
          />
        )
      }
    >
      <div
        className={cn(
          "flex items-start gap-2",
          major ? "min-h-7 py-1 text-[13.5px]" : "min-h-7 py-1 text-[13px]",
        )}
      >
        <Avatar className="size-5 shrink-0">
          <AvatarImage src={item.actor.image ?? undefined} alt="" />
          <AvatarFallback className="text-[9px]">
            {getInitials(item.actor.name)}
          </AvatarFallback>
        </Avatar>
        <p className="min-w-0 leading-5 wrap-break-word text-muted-foreground">
          <Strong>{item.actor.name}</Strong> {sentence(item, change)}{" "}
          <time
            dateTime={item.createdAt}
            title={new Date(item.createdAt).toLocaleString()}
            className="whitespace-nowrap text-xs"
          >
            · {timeLabel(item.createdAt)}
          </time>
          {diff ? (
            <button
              type="button"
              aria-expanded={showDiff}
              onClick={() => setShowDiff((open) => !open)}
              className="ml-2 cursor-pointer whitespace-nowrap text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {showDiff ? "Hide changes" : "View changes"}
            </button>
          ) : null}
        </p>
      </div>
      {diff && showDiff ? (
        <TextDiff before={diff.before} after={diff.after} />
      ) : null}
      {change?.kind === "merge" ? (
        <MergedCard
          title={change.title}
          source={mergedSources?.find((source) => source.id === change.sourceId)}
          workspaceSlug={workspaceSlug}
        />
      ) : null}
    </TimelineRow>
  );
}
