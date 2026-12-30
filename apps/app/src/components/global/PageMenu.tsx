"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@featul/ui/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { Copy, ExternalLink, MoreHorizontal } from "@/components/global/icons";
import { toolButton } from "@/components/requests/RequestsPageHead";
import { getSlugFromPath, publicBoardUrlForWorkspace } from "@/config/nav";
import { useWorkspaceNav } from "@/hooks/useWorkspaceNav";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/** Read only once the menu is open, by when the sidebar has the domain cached. */
function Items({ close }: { close: () => void }) {
  const slug = getSlugFromPath(usePathname() || "/");
  const { verifiedCustomDomain } = useWorkspaceNav(slug);

  const copyLink = async () => {
    close();
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <PopoverList>
      <PopoverListItem role="menuitem" onClick={copyLink}>
        <Copy className="size-4" />
        <span className="text-sm">Copy link</span>
      </PopoverListItem>
      <PopoverListItem
        role="menuitem"
        onClick={() => {
          close();
          window.open(
            publicBoardUrlForWorkspace(slug, verifiedCustomDomain),
            "_blank",
            "noopener,noreferrer",
          );
        }}
      >
        <ExternalLink className="size-4" />
        <span className="text-sm">Open board</span>
      </PopoverListItem>
    </PopoverList>
  );
}

/** The "···" beside a page's tools: copy its link, or open the public board. */
export default function PageMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ActionTooltip label="Page actions">
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Page actions"
            className={cn(
              toolButton,
              "flex w-7 shrink-0 cursor-pointer items-center justify-center px-0",
            )}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list align="end" className="min-w-0 w-fit">
        <Items close={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
