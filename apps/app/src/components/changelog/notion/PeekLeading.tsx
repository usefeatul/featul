"use client";

import { cn } from "@featul/ui/lib/utils";
import type { ChangelogEntryWithTags } from "@/app/workspaces/[slug]/changelog/data";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DownIcon, ExpandIcon, UpIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";

/** What the list hands the editor shown beside it. */
export type PeekControls = {
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  /** "1 of 2 in Drafts" */
  position?: string;
  /** The list row, to follow a publish made from its menu. */
  item?: ChangelogEntryWithTags;
  onSaved: (entryId: string, changes: Partial<ChangelogEntryWithTags>) => void;
};

/** Close, expand and step, at the start of the peek's bar. */
export function PeekLeading({
  onClose,
  onPrev,
  onNext,
  position,
  onExpand,
}: Pick<PeekControls, "onClose" | "onPrev" | "onNext" | "position"> & { onExpand?: () => void }) {
  return (
    <>
      <BarTip label="Close" shortcut="Esc">
        <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
          <ClosePeekIcon />
        </button>
      </BarTip>
      {onExpand ? (
        <BarTip label="Open as full page">
          <button type="button" aria-label="Open as full page" onClick={onExpand} className={barButtonClass}>
            <ExpandIcon />
          </button>
        </BarTip>
      ) : null}
      <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
      <BarTip label="Previous entry" shortcut="Z">
        <button type="button" aria-label="Previous entry" onClick={onPrev} disabled={!onPrev} className={barButtonClass}>
          <UpIcon />
        </button>
      </BarTip>
      <BarTip label="Next entry" shortcut="X">
        <button type="button" aria-label="Next entry" onClick={onNext} disabled={!onNext} className={barButtonClass}>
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
