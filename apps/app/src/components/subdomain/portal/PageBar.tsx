"use client";

import React from "react";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { Copy, EditIcon, FlagIcon, ShareIcon, TrashIcon } from "@/components/global/icons";
import { BarTip, barButtonClass, type BarStep } from "@/components/requests/page/RequestBar";
import { DotsIcon, DownIcon, LinkPropIcon, UpIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { usePostEditAccess } from "@/hooks/usePostEditAccess";
import type { SubdomainRequestDetailData } from "@/types/subdomain";
import EditPostModal from "../request/EditPostModal";
import ReportPostDialog from "../request/ReportPostDialog";
import { useDeletePost } from "../request/actions/RequestDeleteAction";
import { copyPostLink, sharePostLink } from "../request/actions/RequestShareAction";

/** A text action in the bar, such as "Open as page" or "Share". */
export const barTextClass = cn(
  "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3.5",
  notion.text,
  notion.hover,
);

export function Step({ step, label, shortcut, children }: { step?: BarStep; label: string; shortcut: string; children: React.ReactNode }) {
  return (
    <BarTip label={step?.onClick ? label : `No ${label.toLowerCase()}`} shortcut={shortcut}>
      <span className="inline-flex" tabIndex={step?.onClick ? -1 : 0}>
        <button type="button" aria-label={label} disabled={!step?.onClick} onClick={step?.onClick} className={barButtonClass}>
          {children}
        </button>
      </span>
    </BarTip>
  );
}

/** Copy link, share, report, and edit or delete for the team. */
function PageMenu({ post, workspaceSlug, url }: { post: SubdomainRequestDetailData; workspaceSlug: string; url: string }) {
  const [open, setOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const { canEdit } = usePostEditAccess({ workspaceSlug, viewerCanEdit: post.viewerCanEdit });
  const deletion = useDeletePost(post.id, workspaceSlug);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <BarTip label="More">
          <PopoverTrigger asChild>
            <button type="button" aria-label="More" className={barButtonClass}>
              <DotsIcon />
            </button>
          </PopoverTrigger>
        </BarTip>
        <PopoverContent align="end" list className="w-fit min-w-0">
          <PopoverList>
            <PopoverListItem onClick={run(() => void copyPostLink(url))}>
              <Copy className="size-4" />
              <span className="text-sm">Copy link</span>
            </PopoverListItem>
            <PopoverListItem onClick={run(() => void sharePostLink(url, post.title))}>
              <ShareIcon className="size-4" />
              <span className="text-sm">Share</span>
            </PopoverListItem>
            <PopoverListItem onClick={run(() => setReportOpen(true))}>
              <FlagIcon className="size-4" />
              <span className="text-sm">Report</span>
            </PopoverListItem>
            {canEdit ? (
              <>
                <PopoverSeparator />
                <PopoverListItem onClick={run(() => setEditOpen(true))}>
                  <EditIcon className="size-4" />
                  <span className="text-sm">Edit post</span>
                </PopoverListItem>
                <PopoverListItem onClick={run(deletion.openConfirm)} className="text-destructive">
                  <TrashIcon className="size-4" />
                  <span className="text-sm">Delete post</span>
                </PopoverListItem>
              </>
            ) : null}
          </PopoverList>
        </PopoverContent>
      </Popover>
      {canEdit ? <EditPostModal open={editOpen} onOpenChange={setEditOpen} workspaceSlug={workspaceSlug} post={post} /> : null}
      <ReportPostDialog open={reportOpen} onOpenChange={setReportOpen} postId={post.id} />
      {deletion.dialog}
    </>
  );
}

/**
 * The bar above a request, in the side peek and on its own page alike: the way out (`leading`),
 * stepping through the list, then share, copy link and more.
 */
export function PageBar({
  leading,
  prev,
  next,
  position,
  post,
  slug,
  workspaceSlug,
  className,
  shareClassName,
}: {
  leading: React.ReactNode;
  prev?: BarStep;
  next?: BarStep;
  /** "3 of 1,076" */
  position?: string;
  post?: SubdomainRequestDetailData;
  slug: string;
  workspaceSlug: string;
  className?: string;
  /** Extra classes for Share, such as the strip's soft button. */
  shareClassName?: string;
}) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/board/p/${encodeURIComponent(slug)}` : "";
  const stepping = Boolean(prev || next);

  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4", notion.font, className)}>
      {leading}
      {stepping ? (
        <>
          <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
          <Step step={prev} label="Previous idea" shortcut="Z">
            <UpIcon />
          </Step>
          <Step step={next} label="Next idea" shortcut="X">
            <DownIcon />
          </Step>
        </>
      ) : null}
      {position ? (
        <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>{position}</span>
      ) : null}
      <div className="flex-1" />
      {post ? (
        <>
          <button type="button" onClick={() => void sharePostLink(url, post.title)} className={cn(barTextClass, shareClassName)}>
            Share
          </button>
          <BarTip label="Copy link">
            <button type="button" aria-label="Copy link" onClick={() => void copyPostLink(url)} className={barButtonClass}>
              <LinkPropIcon />
            </button>
          </BarTip>
          <PageMenu post={post} workspaceSlug={workspaceSlug} url={url} />
        </>
      ) : null}
    </div>
  );
}
