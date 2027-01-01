"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverSeparator,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { ChangelogDraftIcon, ChangelogPublishedIcon, Copy, ExternalLink, TrashIcon } from "@/components/global/icons";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DotsIcon, DownIcon, ExpandIcon, UpIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import type { SaveStatus } from "@/components/requests/page/autosave";
import { ShortDay } from "./bits";
import { FullLockTag } from "./trends";
import type { ArticleStatus } from "./view";

export type ArticleSteps = {
  onPrev?: () => void;
  onNext?: () => void;
  /** "2 of 2 in Getting started" */
  position?: string;
};

/** The arrows and the place in the collection, after the bar's first buttons. */
export function ArticleStepper({ onPrev, onNext, position }: ArticleSteps) {
  return (
    <>
      <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
      <BarTip label="Previous article" shortcut="Z">
        <button type="button" aria-label="Previous article" onClick={onPrev} disabled={!onPrev} className={barButtonClass}>
          <UpIcon />
        </button>
      </BarTip>
      <BarTip label="Next article" shortcut="X">
        <button type="button" aria-label="Next article" onClick={onNext} disabled={!onNext} className={barButtonClass}>
          <DownIcon />
        </button>
      </BarTip>
      {position ? (
        <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>
          {position}
        </span>
      ) : null}
    </>
  );
}

/** The start of the side peek's bar. */
export function ArticlePeekLeading({
  onClose,
  onExpand,
  ...steps
}: ArticleSteps & { onClose: () => void; onExpand: () => void }) {
  return (
    <>
      <BarTip label="Close" shortcut="Esc">
        <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
          <ClosePeekIcon />
        </button>
      </BarTip>
      <BarTip label="Open as full page">
        <button type="button" aria-label="Open as full page" onClick={onExpand} className={barButtonClass}>
          <ExpandIcon />
        </button>
      </BarTip>
      <ArticleStepper {...steps} />
    </>
  );
}

const textButton = cn(
  "flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.text,
  notion.hover,
);

/** The bar above an article: where it is, when it changed, and what can be done with it. */
export function ArticleBar({
  leading,
  status,
  save,
  updatedAt,
  url,
  onStatusChange,
  onDelete,
  controls,
  notice,
  action,
  compact = false,
  split = false,
  publishLabel = "Publish",
  unpublishLabel = "Unpublish",
  onPublishLocked,
  deletion = {
    label: "Delete",
    title: "Delete article",
    description: "This article will be permanently removed from your help center.",
  },
}: {
  leading: ReactNode;
  status: ArticleStatus;
  save: SaveStatus;
  updatedAt?: string | Date;
  /** The article's address on the help center. */
  url?: string;
  onStatusChange?: (status: ArticleStatus) => void;
  /** Deletes it; unset for an article that isn't saved yet. */
  onDelete?: () => Promise<void>;
  /** Language and history, before the saved state. */
  controls?: ReactNode;
  /** A word about the article's state, after the saved state. */
  notice?: ReactNode;
  /** A button after everything else but the menu. */
  action?: ReactNode;
  /** The narrower bar of the side peek. */
  compact?: boolean;
  /** Keeps everything but the leading buttons in the right half, clear of a divider down the middle. */
  split?: boolean;
  publishLabel?: string;
  unpublishLabel?: string;
  /** Set once the plan has no room to publish: Publish shows a lock and calls this instead. */
  onPublishLocked?: () => void;
  deletion?: { label: string; title: string; description: string };
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Drafts have no public page to share or open.
  const publicUrl = status === "published" ? url : undefined;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl!);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const item = (icon: ReactNode, label: string, run: () => void, destructive = false) => (
    <PopoverListItem
      role="menuitem"
      onClick={() => {
        setMenuOpen(false);
        run();
      }}
      className={cn(destructive && "text-destructive")}
    >
      {icon}
      <span className="text-sm">{label}</span>
    </PopoverListItem>
  );

  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4", notion.font)}>
      {leading}
      <div className="flex-1" />
      {/* The wrapper is only a box when split; otherwise its contents sit in the bar itself. */}
      <div className={split ? "contents lg:@container/bar lg:flex lg:w-1/2 lg:min-w-0 lg:items-center lg:justify-end lg:gap-0.5 lg:pl-2" : "contents"}>
      {controls}
      <span
        role="status"
        aria-live="polite"
        // A translation's bar is fuller, so it shows this only where there is room.
        className={cn(
          "hidden shrink-0 px-1.5 text-[13px] leading-4",
          // The last @ width is how narrow a split bar's right half can be and still fit it.
          !action ? "md:block @max-[540px]/bar:hidden" : !compact && "xl:block @max-[600px]/bar:hidden",
          notion.faint,
        )}
      >
        {save === "saving" ? (
          "Saving…"
        ) : updatedAt ? (
          <>
            Edited <ShortDay value={updatedAt} />
          </>
        ) : null}
      </span>
      {notice}
      {publicUrl ? (
        <>
          <button type="button" onClick={copyLink} className={textButton}>
            Share
          </button>
          <BarTip label="View on the help center">
            <a href={publicUrl} target="_blank" rel="noreferrer" aria-label="View on the help center" className={barButtonClass}>
              <ExternalLink className="size-4" />
            </a>
          </BarTip>
        </>
      ) : null}
      {action}
      {onDelete ? (
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <BarTip label="More actions">
            <PopoverTrigger asChild>
              <button type="button" aria-label="More actions" className={barButtonClass}>
                <DotsIcon />
              </button>
            </PopoverTrigger>
          </BarTip>
          <PopoverContent list align="end" className="w-fit min-w-0">
            <PopoverList>
              {publicUrl ? item(<Copy className="size-4" />, "Copy link", () => void copyLink()) : null}
              {onStatusChange
                ? status === "published"
                  ? item(<ChangelogDraftIcon className="size-4" />, unpublishLabel, () => onStatusChange("draft"))
                  : onPublishLocked
                    ? (
                        <PopoverListItem
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onPublishLocked();
                          }}
                        >
                          <ChangelogPublishedIcon className="size-4 opacity-60" />
                          <span className={cn("mr-3 text-sm", notion.faint)}>{publishLabel}</span>
                          <FullLockTag className="ml-auto" />
                          <span className="sr-only">. Every published spot on the free plan is taken. View plans</span>
                        </PopoverListItem>
                      )
                    : item(<ChangelogPublishedIcon className="size-4" />, publishLabel, () => onStatusChange("published"))
                : null}
              <PopoverSeparator />
              {item(<TrashIcon className="size-4" />, deletion.label, () => setConfirming(true), true)}
            </PopoverList>
          </PopoverContent>
        </Popover>
      ) : null}
      </div>
      {onDelete ? (
        <DestructiveConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          isPending={deleting}
          onConfirm={async () => {
            setDeleting(true);
            try {
              await onDelete();
              setConfirming(false);
            } finally {
              setDeleting(false);
            }
          }}
          title={deletion.title}
          description={deletion.description}
        />
      ) : null}
    </div>
  );
}
