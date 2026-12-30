"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Copy, Trash2 } from "@/components/global/icons";
import { barButtonClass } from "@/components/requests/page/RequestBar";
import { DotsIcon } from "@/components/requests/page/icons";
import { memberName } from "@/lib/member/view";
import type { Member } from "@/types/team";

/** The "⋯" of a member: copy their email, and remove them where allowed. */
export function MemberMenu({
  member,
  isPending,
  onRemove,
}: {
  member: Member;
  isPending: boolean;
  /** Left out when they can't be removed from here. */
  onRemove?: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const copy = async () => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(member.email ?? "");
      toast.success("Email copied");
    } catch {
      toast.error("Couldn't copy the email");
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="More actions">
          <PopoverTrigger asChild>
            <button type="button" aria-label="More" className={barButtonClass}>
              <DotsIcon />
            </button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="end" className="min-w-0 w-fit">
          <PopoverList>
            {member.email ? (
              <PopoverListItem role="menuitem" onClick={copy}>
                <Copy aria-hidden className="size-3.5" />
                <span className="text-sm">Copy</span>
              </PopoverListItem>
            ) : null}
            {onRemove ? (
              <PopoverListItem
                role="menuitem"
                className="text-destructive"
                onClick={() => {
                  setOpen(false);
                  setConfirm(true);
                }}
              >
                <Trash2 aria-hidden className="size-3.5" />
                <span className="text-sm">Remove</span>
              </PopoverListItem>
            ) : null}
          </PopoverList>
        </PopoverContent>
      </Popover>
      {onRemove ? (
        <DestructiveConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          isPending={isPending}
          title={`Remove ${memberName(member)}?`}
          description="They lose access to this workspace. Their requests and comments stay."
          confirmLabel="Remove"
          pendingLabel="Removing..."
          onConfirm={() => void onRemove().then((ok) => ok && setConfirm(false))}
        />
      ) : null}
    </>
  );
}
