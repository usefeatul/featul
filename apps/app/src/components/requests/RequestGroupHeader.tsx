"use client";

import { cn } from "@featul/ui/lib/utils";
import { Plus } from "@/components/global/icons";
import { statusLabel } from "@/lib/roadmap";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import StatusIcon from "./StatusIcon";

const TONES: Record<RequestGroupStatus, string> = {
  pending: "bg-[#CECA8C] dark:bg-[#8C8A36]/40",
  review: "bg-[#A8C8F9] dark:bg-[#4A86F0]/35",
  planned: "bg-[#DCDCDE] dark:bg-white/[0.12]",
  progress: "bg-[#F4C778] dark:bg-[#C39116]/40",
  completed: "bg-[#B2D4A6] dark:bg-[#4CAD3A]/35",
  closed: "bg-[#F1BDBA] dark:bg-[#CF5450]/35",
};

/** Opens one status group of the list. */
export default function RequestGroupHeader({
  status,
  count,
  onAdd,
}: {
  status: RequestGroupStatus;
  count: number;
  onAdd?: () => void;
}) {
  const label = statusLabel(status);
  return (
    <li className="flex list-none items-center gap-2 mt-[13px] mb-px h-10 px-4 first:mt-0 sm:px-6 lg:px-7">
      <h2 className={cn("flex h-8 items-center gap-2 rounded-[999px] pl-2.5 pr-3.5 text-[13px] font-semibold", TONES[status])}>
        <StatusIcon status={status} className="size-4" mono />
        {label}
      </h2>
      <span className="flex h-8 min-w-7 items-center justify-center rounded-[999px] bg-muted/80 px-2 text-[13px] tabular-nums text-muted-foreground dark:bg-white/[0.06]">
        {count}
      </span>
      {onAdd ? (
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Create a ${label.toLowerCase()} post`}
          title={`Create a ${label.toLowerCase()} post`}
          className="flex h-8 w-7 cursor-pointer items-center justify-center rounded-[999px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Plus className="size-4" />
        </button>
      ) : null}
    </li>
  );
}
