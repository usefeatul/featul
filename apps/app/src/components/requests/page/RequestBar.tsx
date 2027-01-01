"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@featul/ui/components/tooltip";
import { cn } from "@featul/ui/lib/utils";
import { ShortcutKey } from "@/components/global/keys";
import { workspaceHost } from "@/config/domain";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { MergePopover } from "../MergePopover";
import Menu from "../menu";
import { notion } from "./notion";
import { CommentPropIcon, DotsIcon, DownIcon, StarPropIcon, UpIcon } from "./icons";

/** A 28px square action, as in the Paper mock. */
export const barButtonClass = cn(
  "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] p-0 text-[#5F5E5B] transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent data-[state=open]:bg-[#37352F]/[0.06] dark:text-[#9B9B9B] dark:data-[state=open]:bg-white/[0.055] [&_svg]:size-4",
  notion.hover,
);

export type BarStep = { href?: string; onClick?: () => void };

type RequestBarProps = {
  /** Close, expand or "open in side peek", before the arrows. */
  leading: React.ReactNode;
  prev?: BarStep;
  next?: BarStep;
  /** "1 of 3 in Progress" */
  position?: string;
  post?: {
    id: string;
    slug: string;
    title: string;
    updatedAt?: string | null;
    featured: boolean;
  };
  workspaceSlug: string;
  backHref: string;
  readonly?: boolean;
  onToggleFeatured?: () => void;
  onShowComments?: () => void;
};

export function BarTip({ label, shortcut, children }: { label: string; shortcut?: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium">
        <span>{label}</span>
        {shortcut ? <ShortcutKey>{shortcut}</ShortcutKey> : null}
      </TooltipContent>
    </Tooltip>
  );
}

function Step({ step, label, shortcut, children }: { step?: BarStep; label: string; shortcut: string; children: React.ReactNode }) {
  if (step?.href) {
    return (
      <BarTip label={label} shortcut={shortcut}>
        <Link href={step.href} prefetch aria-label={label} aria-keyshortcuts={shortcut.toLowerCase()} className={barButtonClass}>
          {children}
        </Link>
      </BarTip>
    );
  }
  return (
    <BarTip label={step?.onClick ? label : `No ${label.toLowerCase()}`} shortcut={shortcut}>
      <span className="inline-flex" tabIndex={step?.onClick ? -1 : 0}>
        <button
          type="button"
          aria-label={label}
          aria-keyshortcuts={shortcut.toLowerCase()}
          disabled={!step?.onClick}
          onClick={step?.onClick}
          className={barButtonClass}
        >
          {children}
        </button>
      </span>
    </BarTip>
  );
}

/** The bar above a request: back to the list, step through requests, and the page's actions. */
export default function RequestBar({
  leading,
  prev,
  next,
  position,
  post,
  workspaceSlug,
  backHref,
  readonly,
  onToggleFeatured,
  onShowComments,
}: RequestBarProps) {
  const timeLabel = useTimeLabel();
  const share = async () => {
    if (!post) return;
    const url = `https://${workspaceHost(workspaceSlug)}/board/p/${encodeURIComponent(post.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy the link. Please try again.");
    }
  };

  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4", notion.font)}>
      {leading}
      <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
      <Step step={prev} label="Previous request" shortcut="Z">
        <UpIcon />
      </Step>
      <Step step={next} label="Next request" shortcut="X">
        <DownIcon />
      </Step>
      {position ? (
        <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>{position}</span>
      ) : null}
      <div className="flex-1" />
      {post ? (
        <>
          {post.updatedAt ? (
            <span className={cn("hidden pr-1.5 text-[13px] leading-4 md:block", notion.faint)} suppressHydrationWarning>
              Edited {timeLabel(post.updatedAt)}
            </span>
          ) : null}
          <button
            type="button"
            onClick={share}
            className={cn("h-7 cursor-pointer rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring", notion.text, notion.hover)}
          >
            Share
          </button>
          {onShowComments ? (
            <BarTip label="Comments">
              <button type="button" aria-label="Comments" onClick={onShowComments} className={barButtonClass}>
                <CommentPropIcon />
              </button>
            </BarTip>
          ) : null}
          {onToggleFeatured && !readonly ? (
            <BarTip label={post.featured ? "Featured. Click to unfeature" : "Feature this request"}>
              <button
                type="button"
                aria-label={post.featured ? "Unfeature this request" : "Feature this request"}
                aria-pressed={post.featured}
                onClick={onToggleFeatured}
                className={cn(barButtonClass, post.featured && "text-[#C39116] dark:text-[#E0B341]")}
              >
                <StarPropIcon aria-hidden />
              </button>
            </BarTip>
          ) : null}
          {!readonly ? <MergePopover postId={post.id} workspaceSlug={workspaceSlug} className={barButtonClass} /> : null}
          <Menu
            postId={post.id}
            postSlug={post.slug}
            workspaceSlug={workspaceSlug}
            title={post.title}
            backHref={backHref}
            readonly={readonly}
            className={barButtonClass}
            icon={<DotsIcon />}
          />
        </>
      ) : null}
    </div>
  );
}
