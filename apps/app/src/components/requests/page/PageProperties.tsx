"use client";

import React, { useState } from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import BoardPicker from "../meta/BoardPicker";
import StatusPicker from "../meta/StatusPicker";
import FlagsPicker from "../meta/FlagsPicker";
import TagsPicker from "../meta/TagsPicker";
import VisibilityPicker from "../meta/VisibilityPicker";
import { SOURCE_LABELS, usePostVisibility } from "../properties";
import type { RequestDetailData, RequestFlags } from "@/types/request";
import type { RoadmapStatus } from "@/lib/roadmap";
import { getActiveRequestFlags } from "@/components/global/flag-visuals";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import { PersonAvatar } from "@/components/global/PersonAvatar";
import { relativeTime } from "@/lib/time";
import { FLAG_COLOR, STATUS_COLOR, longDate, notion, notionChip, tagColor } from "./notion";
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
  StatusPropIcon,
  TagsPropIcon,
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
  votes: number;
  authorName: string;
  requestHref: (slug: string) => string;
  onOpenRequest?: (slug: string) => void;
  /** Show Visibility and Flags without the "more properties" toggle. */
  expanded?: boolean;
};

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

export function StatusChip({ status }: { status: RoadmapStatus }) {
  const color = notionChip[STATUS_COLOR[status]];
  return (
    <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-sm leading-[18px] capitalize", color.chip)}>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", color.dot)} />
      {status}
    </span>
  );
}

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[22px] max-w-48 items-center rounded-[4px] px-[7px] text-sm leading-[18px]", className)}>
      <span className="truncate">{children}</span>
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
  votes,
  authorName,
  requestHref,
  onOpenRequest,
  expanded = false,
}: PagePropertiesProps) {
  const canEdit = !readonly;
  const [showMore, setShowMore] = useState(expanded);
  const [board, setBoard] = useState({
    name: post.boardName,
    slug: post.boardSlug,
    isPublic: post.boardIsPublic,
    isVisible: post.boardIsVisible,
  });
  const [tags, setTags] = useState(post.tags || []);
  const { isPrivate, saving, setVisibility } = usePostVisibility(post.id, Boolean(post.isPrivate));
  const boardPublic = board.isPublic !== false && board.isVisible !== false;
  const everyone = boardPublic && !isPrivate;
  const createdAt = post.publishedAt ?? post.createdAt;
  const activeFlags = getActiveRequestFlags(flags);
  const integrations = (post.metadata as { integrations?: { github?: string } } | null)?.integrations;
  const github = typeof integrations?.github === "string" ? integrations.github : null;
  const mergedSources = post.mergedSources ?? [];
  const mergedVotes = mergedSources.reduce((sum, source) => sum + (source.upvotes ?? 0), 0);
  const mergedCount = post.mergedCount ?? mergedSources.length;

  const boardValue = <Chip className={notionChip.gray.chip}>{board.name}</Chip>;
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
  const visibilityValue = (
    <>
      {everyone ? null : <WorkspaceMark slug={workspaceSlug} className="size-3.5" />}
      {everyone ? "Everyone" : "Only your team"}
    </>
  );
  const flagsValue =
    activeFlags.length > 0 ? (
      <span className="flex flex-wrap items-center gap-1.5">
        {activeFlags.map(({ key, label }) => (
          <Chip key={key} className={notionChip[key === "isFeatured" ? FLAG_COLOR.featured : key === "isLocked" ? FLAG_COLOR.locked : FLAG_COLOR.pinned].chip}>
            {label}
          </Chip>
        ))}
      </span>
    ) : (
      <Empty icon={EmptyFlagsIcon} />
    );

  return (
    <dl aria-label="Request properties" className="flex flex-col gap-0.5 pb-3.5">
      <Row icon={StatusPropIcon} label="Status">
        {canEdit ? (
          <StatusPicker
            postId={post.id}
            value={status}
            onChange={onStatusChange}
            trigger={
              <button type="button" aria-label={`Status: ${status}`} className={valueClass}>
                <StatusChip status={status} />
              </button>
            }
          />
        ) : (
          <StatusChip status={status} />
        )}
      </Row>
      <Row icon={VotesPropIcon} label="Votes">
        <span className={cn(staticValueClass, "tabular-nums")}>{votes}</span>
      </Row>
      <Row icon={BoardPropIcon} label="Board">
        {canEdit ? (
          <BoardPicker
            postId={post.id}
            workspaceSlug={workspaceSlug}
            value={board}
            onChange={(next) => setBoard((current) => ({ ...current, ...next }))}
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
            onChange={setTags}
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
        <time dateTime={createdAt} title={relativeTime(createdAt)} className={staticValueClass} suppressHydrationWarning>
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
          <RequestLink
            slug={post.mergedInto.slug}
            title={post.mergedInto.title}
            requestHref={requestHref}
            onOpenRequest={onOpenRequest}
          />
        </Row>
      ) : mergedCount > 0 ? (
        <Row icon={MergePropIcon} label="Merged">
          <a href="#merged-requests" className={cn(textClass, notion.link)}>
            {mergedCount} {mergedCount === 1 ? "request" : "requests"}
            {mergedVotes > 0 ? ` · +${mergedVotes} votes` : ""}
          </a>
        </Row>
      ) : null}
      {showMore ? (
        <>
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
        </>
      ) : null}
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
        {showMore ? "Hide 2 properties" : "2 more properties"}
      </button>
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
