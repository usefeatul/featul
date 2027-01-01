"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import BoardPicker from "../meta/BoardPicker";
import StatusPicker from "../meta/StatusPicker";
import FlagsPicker from "../meta/FlagsPicker";
import TagsPicker from "../meta/TagsPicker";
import VisibilityPicker from "../meta/VisibilityPicker";
import TimelinePicker from "../meta/TimelinePicker";
import { SOURCE_LABELS, usePostVisibility } from "../properties";
import type { RequestDetailData, RequestFlags, RequestPatch } from "@/types/request";
import type { RoadmapStatus } from "@/lib/roadmap";
import { getActiveRequestFlags } from "@/components/global/flag-visuals";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import BoardDot from "@/components/global/BoardDot";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { MemberList } from "@/components/global/MemberList";
import { useVoters } from "../voters";
import { StatusTag } from "@/components/global/peek/blocks";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { formatRoadmapDates, hasRoadmapDates, readRoadmapDates, type RoadmapDates } from "@/lib/roadmap-dates";
import { FLAG_COLOR, FLAG_KIND, longDate, notion, notionChip, rowButtonClass, tagColor } from "./notion";
import { UnmergeTrigger } from "../Unmerge";
import { MergedProperty } from "./MergedProperty";
import {
  BoardPropIcon,
  CalendarPropIcon,
  ChevronPropIcon,
  EmptyFlagsIcon,
  EmptyTagsIcon,
  EyePropIcon,
  FlagPropIcon,
  LinkPropIcon,
  MergePropIcon,
  PersonPropIcon,
  PlusPropIcon,
  StatusPropIcon,
  TagsPropIcon,
  TimelinePropIcon,
  VotesPropIcon,
} from "./icons";
import { EmptyNote } from "./empty";

type PagePropertiesProps = {
  post: RequestDetailData;
  workspaceSlug: string;
  readonly?: boolean;
  status: RoadmapStatus;
  onStatusChange: (status: RoadmapStatus) => void;
  flags: RequestFlags;
  onFlagsChange: (flags: RequestFlags) => void;
  authorName: string;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
  onVoteChange?: VoteChange;
  /** Tells the list what changed here, so its row keeps up. */
  onPatch?: (patch: RequestPatch) => void;
};

export type VoteChange = (upvotes: number, hasVoted: boolean) => void;

const textClass = cn("text-sm leading-[18px]", notion.text);
/** The value cell lights up on hover, like a Notion property. */
const valueClass = cn(
  "-mx-1.5 inline-flex min-h-[30px] min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-wait",
  notion.hover,
  textClass,
);
const staticValueClass = cn("inline-flex min-w-0 items-center gap-1.5", textClass);

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[34px] items-center">
      <dt className={cn("flex w-32 shrink-0 items-center gap-2 text-sm leading-[18px] sm:w-40", notion.label)}>
        <Icon className={cn("size-4 shrink-0", notion.icon)} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="flex min-w-0 flex-1 flex-wrap items-center">{children}</dd>
    </div>
  );
}

function Empty({ icon }: { icon: React.ComponentType<{ className?: string }> }) {
  return <EmptyNote icon={icon}>Empty</EmptyNote>;
}

function Chip({ className, icon, children }: { className: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[22px] max-w-48 items-center gap-1.5 rounded-[4px] px-[7px] text-sm leading-[18px]", className)}>
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Your own vote, who else has voted, and the team's way to add a member's. */
function VotesValue({
  post,
  workspaceSlug,
  readonly,
  onChange,
}: {
  post: RequestDetailData;
  workspaceSlug: string;
  readonly?: boolean;
  /** Told about a vote cast here, so the list behind can show the new count. */
  onChange?: VoteChange;
}) {
  const [open, setOpen] = useState(false);
  const { tally, onVote, voters, votedIds, members, meId, canActForOthers, toggleMember, saving } = useVoters({
    postId: post.id,
    workspaceSlug,
    upvotes: post.upvotes,
    hasVoted: post.hasVoted,
    initialVoters: post.voters,
    readonly,
  });
  // Only changes: what the request arrived with is already known.
  const reported = useRef({ upvotes: post.upvotes, hasVoted: Boolean(post.hasVoted) });
  const notify = useRef(onChange);
  notify.current = onChange;
  useEffect(() => {
    const last = reported.current;
    if (last.upvotes === tally.upvotes && last.hasVoted === tally.hasVoted) return;
    reported.current = { upvotes: tally.upvotes, hasVoted: tally.hasVoted };
    notify.current?.(tally.upvotes, tally.hasVoted);
  }, [tally.upvotes, tally.hasVoted]);
  const others = Math.max(tally.upvotes, voters.length) - voters.length;
  const names = voters.map((voter) => voter.name).join(", ") + (others > 0 ? ` and ${others} more` : "");

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2.5">
      <UpvoteButton
        key={tally.revision}
        postId={post.id}
        upvotes={tally.upvotes}
        hasVoted={tally.hasVoted}
        className="h-6 px-2 tabular-nums"
        onChange={onVote}
      />
      {voters.length > 0 ? (
        <span className="flex -space-x-1.5" title={names}>
          <span className="sr-only">Upvoted by {names}</span>
          {voters.slice(0, 5).map((voter) => (
            <PersonAvatar
              key={voter.id}
              name={voter.name}
              image={voter.image}
              seed={voter.seed}
              className="size-5 rounded-[50%] ring-2 ring-background after:hidden"
            />
          ))}
        </span>
      ) : null}
      {canActForOthers && !readonly ? (
        <Popover open={open} onOpenChange={setOpen}>
          <ActionTooltip label="Add a voter">
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Add a voter"
                className={cn(
                  "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[50%] border border-dashed border-muted-foreground/40 transition-colors hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-ring",
                  notion.faint,
                )}
              >
                <PlusPropIcon className="size-3" />
              </button>
            </PopoverTrigger>
          </ActionTooltip>
          <PopoverContent align="start" list>
            <MemberList
              members={members}
              meId={meId}
              role="menuitemcheckbox"
              isSelected={(userId) => votedIds.has(userId)}
              onSelect={toggleMember}
              disabled={saving}
            />
          </PopoverContent>
        </Popover>
      ) : null}
    </span>
  );
}

/** "featul/app#412" from a GitHub issue link. */
function githubLabel(value: string) {
  const match = value.match(/github\.com\/([^/]+)\/([^/]+)\/(?:issues|pull)\/(\d+)/);
  return match ? `${match[1]}/${match[2]}#${match[3]}` : value.replace(/^https?:\/\//, "");
}

/** The Notion-style property list under a request's title. */
export function PageProperties({
  post,
  workspaceSlug,
  readonly,
  status,
  onStatusChange,
  flags,
  onFlagsChange,
  authorName,
  requestHref,
  onOpenRequest,
  onVoteChange,
  onPatch,
}: PagePropertiesProps) {
  const timeLabel = useTimeLabel();
  const canEdit = !readonly;
  // Unmerging is for the people who can merge: the same rule as the Merge button.
  const canUnmerge = canEdit;
  const [showMore, setShowMore] = useState(false);
  const [board, setBoard] = useState({
    name: post.boardName,
    slug: post.boardSlug,
    isPublic: post.boardIsPublic,
    isVisible: post.boardIsVisible,
  });
  const [tags, setTags] = useState(post.tags || []);
  const [planned, setPlanned] = useState<RoadmapDates>(() => readRoadmapDates(post.metadata));
  const { isPrivate, saving, setVisibility } = usePostVisibility(post.id, Boolean(post.isPrivate), (next) =>
    onPatch?.({ isPrivate: next }),
  );
  const boardPublic = board.isPublic !== false && board.isVisible !== false;
  const everyone = boardPublic && !isPrivate;
  const createdAt = post.publishedAt ?? post.createdAt;
  const activeFlags = getActiveRequestFlags(flags);
  const integrations = (post.metadata as { integrations?: { github?: string } } | null)?.integrations;
  const github = typeof integrations?.github === "string" ? integrations.github : null;
  const mergedSources = post.mergedSources ?? [];
  const mergedCount = post.mergedCount ?? mergedSources.length;

  const boardValue = (
    <span className="inline-flex min-w-0 items-center gap-2">
      <BoardDot boardSlug={board.slug} className="size-2" />
      <span className="truncate">{board.name}</span>
    </span>
  );
  // Flags stay folded away until one is set or asked for.
  const showFlags = showMore || activeFlags.length > 0;
  const tagsValue =
    tags.length > 0 ? (
      <span className="flex min-w-0 flex-wrap gap-1.5 py-1">
        {tags.map((tag) => (
          <Chip key={tag.id} className={notionChip[tagColor(tag.slug || tag.name)].chip}>
            {tag.name}
          </Chip>
        ))}
      </span>
    ) : (
      <Empty icon={EmptyTagsIcon} />
    );
  const timelineValue = hasRoadmapDates(planned) ? (
    <span className="truncate">{formatRoadmapDates(planned)}</span>
  ) : (
    <Empty icon={TimelinePropIcon} />
  );
  const visibilityValue = (
    <>
      {everyone ? null : <WorkspaceMark slug={workspaceSlug} className="size-3.5" />}
      {everyone ? "Everyone" : "Only your team"}
    </>
  );
  const flagsValue =
    activeFlags.length > 0 ? (
      <span className="flex flex-wrap items-center gap-1.5">
        {activeFlags.map(({ key, label, Icon }) => (
          <Chip
            key={key}
            className={notionChip[FLAG_COLOR[FLAG_KIND[key]]].chip}
            icon={<Icon aria-hidden className="size-3 shrink-0" />}
          >
            {label}
          </Chip>
        ))}
      </span>
    ) : (
      <Empty icon={EmptyFlagsIcon} />
    );

  return (
    <dl aria-label="Request properties" className="flex flex-col pb-3.5 [&>div]:min-h-8">
      <Row icon={StatusPropIcon} label="Status">
        {canEdit ? (
          <StatusPicker
            postId={post.id}
            value={status}
            onChange={onStatusChange}
            trigger={
              <button type="button" aria-label={`Status: ${status}`} className={valueClass}>
                <StatusTag status={status} />
              </button>
            }
          />
        ) : (
          <StatusTag status={status} />
        )}
      </Row>
      {/* Where it sits on the portal's roadmap timeline; only ideas on the roadmap have one. */}
      {hasRoadmapDates(planned) || status === "planned" || status === "progress" || status === "completed" ? (
        <Row icon={TimelinePropIcon} label="Timeline">
          {canEdit ? (
            <TimelinePicker
              postId={post.id}
              value={planned}
              onChange={setPlanned}
              trigger={
                <button type="button" aria-label="Timeline" className={valueClass}>
                  {timelineValue}
                </button>
              }
            />
          ) : (
            timelineValue
          )}
        </Row>
      ) : null}
      <Row icon={VotesPropIcon} label="Votes">
        <VotesValue post={post} workspaceSlug={workspaceSlug} readonly={readonly} onChange={onVoteChange} />
      </Row>
      <Row icon={BoardPropIcon} label="Board">
        {canEdit ? (
          <BoardPicker
            postId={post.id}
            workspaceSlug={workspaceSlug}
            value={board}
            onChange={(next) => {
              setBoard((current) => ({ ...current, ...next }));
              onPatch?.({ boardName: next.name, boardSlug: next.slug });
            }}
            trigger={
              <button type="button" aria-label={`Board: ${board.name}`} className={valueClass}>
                {boardValue}
              </button>
            }
          />
        ) : (
          boardValue
        )}
      </Row>
      <Row icon={TagsPropIcon} label="Tags">
        {canEdit ? (
          <TagsPicker
            workspaceSlug={workspaceSlug}
            postId={post.id}
            value={tags}
            onChange={(next) => {
              setTags(next);
              onPatch?.({ tags: next });
            }}
            trigger={
              <button type="button" aria-label="Manage tags" className={valueClass}>
                {tagsValue}
              </button>
            }
          />
        ) : (
          tagsValue
        )}
      </Row>
      <Row icon={PersonPropIcon} label="Requested by">
        <span className={staticValueClass}>
          <PersonAvatar
            name={authorName}
            image={post.authorPhoto}
            seed={post.authorSeed || post.id}
            className="size-5 rounded-[50%] after:hidden"
          />
          <span className="truncate">{authorName}</span>
        </span>
      </Row>
      <Row icon={CalendarPropIcon} label="Created">
        <time dateTime={createdAt} title={timeLabel(createdAt)} className={staticValueClass} suppressHydrationWarning>
          {longDate.format(new Date(createdAt))}
          {post.source && post.source !== "board" ? (
            <span className={notion.faint}>via {SOURCE_LABELS[post.source]}</span>
          ) : null}
        </time>
      </Row>
      {github ? (
        <Row icon={LinkPropIcon} label="GitHub">
          <a
            href={github.startsWith("http") ? github : `https://github.com/${github}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(textClass, notion.link)}
          >
            {githubLabel(github)}
          </a>
        </Row>
      ) : null}
      {post.mergedInto ? (
        <Row icon={MergePropIcon} label="Merged into">
          <span className="group/merged flex min-h-[30px] min-w-0 flex-1 items-center gap-2">
            <RequestLink
              slug={post.mergedInto.slug}
              title={post.mergedInto.title}
              requestHref={requestHref}
              onOpenRequest={onOpenRequest}
            />
            {canUnmerge ? (
              <UnmergeTrigger postId={post.id}>
                {({ onOpen, onPrefetch }) => (
                  <button
                    type="button"
                    onClick={onOpen}
                    onPointerEnter={onPrefetch}
                    onFocus={onPrefetch}
                    className={cn(rowButtonClass, "group-hover/merged:flex max-sm:flex", notion.label)}
                  >
                    Unmerge
                  </button>
                )}
              </UnmergeTrigger>
            ) : null}
          </span>
        </Row>
      ) : mergedCount > 0 ? (
        <Row icon={MergePropIcon} label="Merged">
          <MergedProperty
            postId={post.id}
            workspaceSlug={workspaceSlug}
            sources={mergedSources}
            count={mergedCount}
            canEdit={canUnmerge}
            requestHref={requestHref}
            onOpenRequest={onOpenRequest}
            valueClass={valueClass}
          />
        </Row>
      ) : null}
      <Row icon={EyePropIcon} label="Visibility">
        {canEdit ? (
          <VisibilityPicker
            workspaceSlug={workspaceSlug}
            isPrivate={isPrivate}
            boardPublic={boardPublic}
            onSelect={setVisibility}
            trigger={
              <button
                type="button"
                aria-label={`Visibility: ${everyone ? "Everyone" : "Only your team"}`}
                disabled={saving}
                className={valueClass}
              >
                {visibilityValue}
              </button>
            }
          />
        ) : (
          <span className={staticValueClass}>{visibilityValue}</span>
        )}
      </Row>
      {showFlags ? (
          <Row icon={FlagPropIcon} label="Flags">
            {canEdit ? (
              <FlagsPicker
                postId={post.id}
                value={flags}
                onChange={onFlagsChange}
                trigger={
                  <button type="button" aria-label="Manage flags" className={valueClass}>
                    {flagsValue}
                  </button>
                }
              />
            ) : (
              flagsValue
            )}
          </Row>
      ) : null}
      {activeFlags.length > 0 ? null : (
      <button
        type="button"
        aria-expanded={showMore}
        onClick={() => setShowMore((open) => !open)}
        className={cn(
          "-mx-1.5 flex min-h-[34px] w-fit cursor-pointer items-center gap-2 rounded-[4px] px-1.5 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          notion.faint,
          notion.hover,
        )}
      >
        <ChevronPropIcon className={cn("size-4 shrink-0 transition-transform", showMore && "rotate-90")} />
        {showMore ? "Hide Flags" : "1 more property"}
      </button>
      )}
    </dl>
  );
}

/** Opens in the peek when there is one, else goes to the request's page. */
export function RequestLink({
  slug,
  title,
  requestHref,
  onOpenRequest,
  className,
}: {
  slug: string;
  title: string;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
  className?: string;
}) {
  return (
    <Link
      href={requestHref(slug)}
      onClick={(event) => {
        if (!onOpenRequest || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        onOpenRequest(slug);
      }}
      className={cn("min-w-0 truncate", textClass, notion.link, className)}
    >
      {title}
    </Link>
  );
}
