"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import CommentList from "@/components/comments/CommentList";
import { LockedNote } from "@/components/comments/LockedNote";
import StatusIcon from "@/components/requests/StatusIcon";
import StatusPicker from "@/components/requests/meta/StatusPicker";
import BoardPicker from "@/components/requests/meta/BoardPicker";
import FlagsPicker from "@/components/requests/meta/FlagsPicker";
import { PeekDivider, peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { longDate, notion, notionChip, tagColor } from "@/components/requests/page/notion";
import {
  BoardPropIcon,
  CalendarPropIcon,
  FlagPropIcon,
  PersonPropIcon,
  StatusPropIcon,
  TagsPropIcon,
  TimelinePropIcon,
  VotesPropIcon,
} from "@/components/requests/page/icons";
import { PostImageGallery } from "@/components/post/PostImageGallery";
import { isMarkdownDescription, RichDescriptionBody } from "@/components/post/RichDescription";
import { MergeSubmissionSection } from "@/components/requests/MergeSubmission";
import { OnboardingPostContent } from "@/components/requests/OnboardingPostContent";
import { isOnboardingPost } from "@/lib/onboarding/post";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import { formatRoadmapDates, hasRoadmapDates, readRoadmapDates } from "@/lib/roadmap-dates";
import { portalStatusLabel as statusLabel } from "../StatusChip";
import { usePostEditAccess } from "@/hooks/usePostEditAccess";
import { getInitials, getPrivacySafeDisplayUser } from "@/utils/user";
import type { CommentData } from "@/types/comment";
import type { RequestFlags } from "@/types/request";
import type { SubdomainRequestDetailData } from "@/types/subdomain";
import { PostBody } from "../request/PostBody";
import { boardDotClass } from "../DomainSidebar";
import { usePortalData } from "../PortalDataProvider";
import { PublicVoteRow } from "./voters";
import { PortalFlagChips } from "./flags";

const valueClass = cn(
  "-mx-1.5 inline-flex min-h-[30px] min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-left text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.hover,
  notion.text,
);
const staticValueClass = cn("inline-flex min-w-0 items-center gap-1.5 text-sm leading-[18px]", notion.text);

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
      <dd className="m-0 flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</dd>
    </div>
  );
}

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[22px] max-w-48 items-center rounded-[4px] px-[7px] text-sm leading-[18px]", className)}>
      <span className="truncate">{children}</span>
    </span>
  );
}

function StatusValue({ status }: { status: string }) {
  return (
    <>
      <StatusIcon status={status} className="size-4 shrink-0" />
      <span className="truncate">{statusLabel(status)}</span>
    </>
  );
}

export type PortalRequestPageProps = {
  post: SubdomainRequestDetailData;
  workspaceSlug: string;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  /** The bar above the page: in the side peek or on the page of its own. */
  bar: React.ReactNode;
  /** In the side peek the page scrolls inside the panel; on its own page the window scrolls. */
  contained?: boolean;
  onVoteChange?: (upvotes: number, hasVoted: boolean) => void;
};

/**
 * A request on the portal, laid out like the workspace's Notion page: title, properties
 * (status, votes with the latest upvoters, board, who asked, when), comments, then the text.
 */
export function PortalRequestPage({
  post,
  workspaceSlug,
  initialComments,
  initialCollapsedIds,
  bar,
  contained = false,
  onVoteChange,
}: PortalRequestPageProps) {
  const portal = usePortalData();
  const { canEdit } = usePostEditAccess({ workspaceSlug, viewerCanEdit: post.viewerCanEdit });
  const [status, setStatus] = React.useState(normalizeRoadmapStatus(post.roadmapStatus || "pending"));
  const [board, setBoard] = React.useState({ name: post.boardName, slug: post.boardSlug });
  const [flags, setFlags] = React.useState<RequestFlags>({
    isPinned: !!post.isPinned,
    isLocked: !!post.isLocked,
    isFeatured: !!post.isFeatured,
  });

  const author = getPrivacySafeDisplayUser(
    post.author
      ? { name: post.author.name ?? undefined, image: post.author.image ?? undefined, email: post.author.email ?? undefined }
      : undefined,
    post.hidePublicMemberIdentity,
    post.id,
  );
  const isGuest = !post.author?.name || author.name === "Guest";
  const boardIndex = Math.max(0, portal.boards.findIndex((b) => b.slug === board.slug));
  const onboarding = isOnboardingPost(post.metadata);
  const content = onboarding ? post.content : post.content?.replace(/\n{2,}/g, "\n");
  const flagged = Boolean(flags.isPinned || flags.isFeatured || flags.isLocked);
  const created = post.publishedAt ?? post.createdAt;
  const planned = readRoadmapDates(post.metadata);

  const article = (
    <article className={cn(peekColumn, "flex min-w-0 flex-col pt-3 pb-20", notion.font)}>
      <div className="pb-2.5 pt-3.5">
        <h1 className={cn(peekTitleClass, notion.text)}>{post.title}</h1>
      </div>

      <dl aria-label="Properties" className="m-0 flex flex-col pb-3">
        <Row icon={StatusPropIcon} label="Status">
          {canEdit ? (
            <StatusPicker
              postId={post.id}
              value={status}
              onChange={setStatus}
              trigger={
                <button type="button" aria-label={`Status: ${statusLabel(status)}`} className={valueClass}>
                  <StatusValue status={status} />
                </button>
              }
            />
          ) : (
            <span className={staticValueClass}>
              <StatusValue status={status} />
            </span>
          )}
        </Row>
        {hasRoadmapDates(planned) ? (
          <Row icon={TimelinePropIcon} label="Timeline">
            <span className={staticValueClass}>
              <span className="truncate">{formatRoadmapDates(planned)}</span>
              <span className={cn("shrink-0", notion.faint)}>Estimate</span>
            </span>
          </Row>
        ) : null}
        <Row icon={VotesPropIcon} label="Votes">
          <PublicVoteRow
            postId={post.id}
            upvotes={post.upvotes}
            hasVoted={post.hasVoted}
            initialVoters={post.publicVoters}
            onChange={onVoteChange}
          />
        </Row>
        <Row icon={BoardPropIcon} label="Board">
          {canEdit ? (
            <BoardPicker
              postId={post.id}
              workspaceSlug={workspaceSlug}
              value={board}
              onChange={(next) => setBoard({ name: next.name, slug: next.slug })}
              trigger={
                <button type="button" aria-label={`Board: ${board.name}`} className={valueClass}>
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", boardDotClass(boardIndex))} />
                  <span className="truncate">{board.name}</span>
                </button>
              }
            />
          ) : (
            <span className={staticValueClass}>
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", boardDotClass(boardIndex))} />
              <span className="truncate">{board.name}</span>
            </span>
          )}
        </Row>
        {post.tags && post.tags.length > 0 ? (
          <Row icon={TagsPropIcon} label="Tags">
            {post.tags.map((tag) => (
              <Chip key={tag.id} className={notionChip[tagColor(tag.slug || tag.name)].chip}>
                {tag.name}
              </Chip>
            ))}
          </Row>
        ) : null}
        {canEdit || flagged ? (
          <Row icon={FlagPropIcon} label="Flags">
            {canEdit ? (
              <FlagsPicker
                postId={post.id}
                value={flags}
                onChange={(next) => setFlags((current) => ({ ...current, ...next }))}
                trigger={
                  <button type="button" aria-label="Manage flags" className={valueClass}>
                    {flagged ? (
                      <PortalFlagChips flags={flags} size="page" />
                    ) : (
                      <span className={notion.placeholder}>Empty</span>
                    )}
                  </button>
                }
              />
            ) : (
              <PortalFlagChips flags={flags} size="page" />
            )}
          </Row>
        ) : null}
        <Row icon={PersonPropIcon} label="Requested by">
          <span className={staticValueClass}>
            <Avatar className="size-5 shrink-0">
              {author.image ? <AvatarImage src={author.image} alt="" /> : null}
              <AvatarFallback className="bg-muted text-[9px] text-muted-foreground">{getInitials(author.name)}</AvatarFallback>
            </Avatar>
            <span className="truncate">{author.name}</span>
          </span>
        </Row>
        <Row icon={CalendarPropIcon} label="Created">
          <span className={staticValueClass} suppressHydrationWarning>
            {longDate.format(new Date(created))}
          </span>
        </Row>
      </dl>

      {/* The request first, then the conversation about it. */}
      <PeekDivider />
      <div className={cn("flex flex-col gap-3 pt-5 pb-6", notion.text)}>
        {content ? (
          onboarding ? (
            <OnboardingPostContent content={content} />
          ) : isMarkdownDescription(post.metadata) ? (
            <RichDescriptionBody content={post.content ?? ""} className={cn("py-[3px]", notion.text)} />
          ) : (
            <PostBody content={content} className="text-base leading-[26px]" />
          )
        ) : (
          <p className={cn("m-0 text-sm", notion.placeholder)}>No description</p>
        )}
        <PostImageGallery image={post.image} metadata={post.metadata} alt={post.title} className="empty:hidden" />
        <MergeSubmissionSection
          mergedInto={post.mergedInto}
          mergedIntoHref={post.mergedInto ? `/board/p/${post.mergedInto.slug}` : undefined}
          mergedSources={post.mergedSources}
          mergedCount={post.mergedCount}
          sourceHref={(slug) => `/board/p/${slug}`}
          hidePublicMemberIdentity={post.hidePublicMemberIdentity}
        />
      </div>
      <PeekDivider />
      <div aria-label="Comments" role="region" className="pt-4 pb-6">
        <CommentList
          inlineComposer
          plain
          hideHeading
          postId={post.id}
          initialCount={post.commentCount}
          workspaceSlug={workspaceSlug}
          surface="public"
          allowComments={post.allowComments}
          initialComments={initialComments}
          initialCollapsedIds={initialCollapsedIds}
          hidePublicMemberIdentity={post.hidePublicMemberIdentity && !isGuest}
          lockedNote={flags.isLocked ? <LockedNote /> : undefined}
        />
      </div>
    </article>
  );

  if (!contained) {
    return (
      <div className={cn("flex min-w-0 flex-col", notion.font)}>
        {bar}
        {article}
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", notion.font)}>
      {bar}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain">{article}</div>
    </div>
  );
}
