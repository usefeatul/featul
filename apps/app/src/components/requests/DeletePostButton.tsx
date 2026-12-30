"use client";

import React, { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PopoverListItem } from "@featul/ui/components/popover";
import { Button } from "@featul/ui/components/button";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { TrashIcon } from "@/components/global/icons";
import { toolbarItemClass } from "@featul/ui/components/toolbar";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  deletePostById,
  dispatchPostDeletedEvent,
  invalidateMemberActivityQueries,
} from "@/lib/post/deletion";

export interface DeletePostButtonProps {
  postId: string;
  workspaceSlug?: string;
  backHref?: string;
  className?: string;
  menuItem?: boolean;
}

export function DeletePostButton({
  postId,
  workspaceSlug,
  backHref,
  className,
  menuItem = false,
}: DeletePostButtonProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const queryClient = useQueryClient();

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const result = await deletePostById(postId);
        if (result.ok) {
          toast.success("Post deleted successfully");

          if (workspaceSlug) {
            dispatchPostDeletedEvent({ postId, workspaceSlug, status: null });
          }

          void invalidateMemberActivityQueries(queryClient);

          const target = backHref || (workspaceSlug ? "/" : null);
          if (target) {
            router.push(target);
            router.refresh();
          } else {
            router.back();
            router.refresh();
          }
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("Could not delete this post. Please try again.");
      } finally {
        setConfirmOpen(false);
      }
    });
  };

  return (
    <>
      {menuItem ? (
        <PopoverListItem onClick={() => setConfirmOpen(true)} disabled={isPending} className={`text-destructive ${className || ""}`}>
          <TrashIcon className="size-4" />
          <span className="text-sm">Delete</span>
        </PopoverListItem>
      ) : <ActionTooltip label="Delete post"><Button
        type="button"
        variant="plain"
        size="icon-sm"
        className={`${toolbarItemClass} ${className || ""}`}
        aria-label="Delete"
        onClick={() => setConfirmOpen(true)}
        disabled={isPending}
      >
        <TrashIcon className="size-3.5" />
      </Button></ActionTooltip>}
      <DestructiveConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        isPending={isPending}
        onConfirm={handleDelete}
        title="Are you absolutely sure?"
        description="This will permanently delete this post."
      />
    </>
  );
}
