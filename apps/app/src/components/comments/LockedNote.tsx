"use client";

import { cn } from "@featul/ui/lib/utils";
import { LockIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";

/**
 * Stands in for the comment box on a locked request, where every new comment is refused.
 * Used on the dashboard request page (with Unlock) and on the portal idea page.
 */
export function LockedNote({ onUnlock }: { onUnlock?: () => void }) {
  return (
    <p className={cn("flex min-h-8 items-center gap-2 text-sm", notion.faint)}>
      <LockIcon aria-hidden className="size-3.5 shrink-0" />
      Locked, so no one can comment.
      {onUnlock ? (
        <button
          type="button"
          onClick={onUnlock}
          className={cn(
            "cursor-pointer rounded-[3px] underline decoration-current/30 underline-offset-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            notion.label,
            "hover:decoration-current",
          )}
        >
          Unlock
        </button>
      ) : null}
    </p>
  );
}
