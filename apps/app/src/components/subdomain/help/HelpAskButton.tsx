"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { CollectIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import CreatePostModal from "../CreatePostModal";
import { usePortalData } from "../PortalDataProvider";

/** A quiet link that opens the post composer, so an unanswered question can become a request. */
export function HelpAskButton({ className, label = "Ask on the board" }: { className?: string; label?: string }) {
  const { subdomain } = usePortalData();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 text-sm leading-5 transition-colors hover:text-[#37352F] focus-visible:outline-2 focus-visible:outline-ring dark:hover:text-[#D4D4D4]",
          notion.label,
          className,
        )}
      >
        <CollectIcon aria-hidden className={cn("size-4", notion.icon)} />
        {label}
      </button>
      <CreatePostModal open={open} onOpenChange={setOpen} workspaceSlug={subdomain} boardSlug={subdomain} />
    </>
  );
}
