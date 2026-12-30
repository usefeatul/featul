"use client";

import { cn } from "@featul/ui/lib/utils";
import { TrashIcon, XMarkIcon } from "@/components/global/icons";
import { BulkStatusPicker } from "@/components/selection/BulkStatusPicker";
import { notion } from "./page/notion";

export const bulkBarButton = cn(
  "h-7 cursor-pointer gap-1.5 rounded-[5px] border-0 bg-transparent px-2 text-[13px] font-normal shadow-none dark:bg-transparent",
  notion.text,
  notion.hover,
);

/** Notion's selection bar: floats under the table while rows are picked. */
export function BulkBar({
  selectedCount,
  isPending,
  isStatusPending = false,
  onStatus,
  onDelete,
  onExit,
  aside = false,
  deleteLabel = "Delete",
  pendingLabel = "Deleting…",
  children,
}: {
  selectedCount: number;
  isPending: boolean;
  isStatusPending?: boolean;
  /** Left off for lists whose status isn't set in bulk. */
  onStatus?: (status: string) => void;
  onDelete: () => void;
  onExit: () => void;
  /** The side peek covers the right of the table, so the bar centres on what is left. */
  aside?: boolean;
  deleteLabel?: string;
  pendingLabel?: string;
  /** Actions of the list's own, before Delete. */
  children?: React.ReactNode;
}) {
  const none = selectedCount === 0;
  return (
    <div
      className={cn(
        "pointer-events-none sticky bottom-6 z-30 mt-6 flex justify-center px-4",
        // Slides to the middle of what the peek leaves showing; the width matches RequestPeek's.
        "transition-[padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
        aside && "lg:pr-[min(620px,calc(100vw-22rem))]",
      )}
    >
      <div
        role="toolbar"
        aria-label="Bulk selection actions"
        className={cn(
          "pointer-events-auto flex h-10 items-center gap-0.5 rounded-[10px] bg-white px-1.5 shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_6px_20px_rgba(15,15,15,0.12)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_6px_20px_rgba(0,0,0,0.45)]",
          notion.font,
        )}
      >
        <span className={cn("px-2 text-[13px] font-medium tabular-nums", none ? notion.faint : "text-[#2383E2]")}>
          {none ? "Tick rows to select" : `${selectedCount} selected`}
        </span>
        {none ? null : (
          <>
            <span aria-hidden className="mx-1 h-5 w-px bg-[#EDECE9] dark:bg-white/10" />
            {onStatus ? (
              <BulkStatusPicker isPending={isStatusPending} onSelect={onStatus} className={bulkBarButton} />
            ) : null}
            {children}
            <button
              type="button"
              onClick={onDelete}
              disabled={isPending}
              className={cn(bulkBarButton, "flex items-center text-[#C4554D] dark:text-[#E16F64]")}
            >
              <TrashIcon aria-hidden className="size-3.5" />
              {isPending ? pendingLabel : deleteLabel}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onExit}
          aria-label="Stop selecting"
          title="Stop selecting (Esc)"
          className={cn("ml-0.5 flex size-7 cursor-pointer items-center justify-center rounded-[5px]", notion.hover, notion.icon)}
        >
          <XMarkIcon className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
