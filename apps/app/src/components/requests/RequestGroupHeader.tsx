"use client";

import { Plus } from "@/components/global/icons";
import { statusLabel } from "@/lib/roadmap";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import StatusIcon from "./StatusIcon";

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
    // Plain text in line with the rows below: icon over their icons, label over their titles.
    <li className="flex list-none items-center gap-3 mt-4 h-8 px-4 first:mt-0 sm:px-6 lg:px-10">
      <StatusIcon status={status} className="size-4 shrink-0" />
      <h2 className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
        {label}
        <span className="font-normal tabular-nums text-muted-foreground">{count}</span>
      </h2>
      {onAdd ? (
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Create a ${label.toLowerCase()} post`}
          title={`Create a ${label.toLowerCase()} post`}
          className="-ml-1 flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Plus className="size-3.5" />
        </button>
      ) : null}
    </li>
  );
}
