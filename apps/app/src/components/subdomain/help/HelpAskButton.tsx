"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { CollectIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import CreatePostModal from "../CreatePostModal";
import { usePortalData } from "../PortalDataProvider";

/**
 * Opens the post composer, so an unanswered question can become a request: a quiet link, or a
 * bordered button (`variant="button"`) for the card at the end of an article.
 */
export function HelpAskButton({
  className,
  label = "Ask on the board",
  variant = "link",
}: {
  className?: string;
  label?: string;
  variant?: "link" | "button";
}) {
  const { subdomain } = usePortalData();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          variant === "button"
            ? cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center rounded-lg border border-[#E3E2E0] px-3 text-[13px] font-medium leading-[18px] transition-colors hover:bg-[#37352F]/[0.04] focus-visible:outline-2 focus-visible:outline-ring dark:border-white/[0.12] dark:hover:bg-white/[0.05]",
                notion.text,
              )
            : cn(
                "inline-flex cursor-pointer items-center gap-2 text-sm leading-5 transition-colors hover:text-[#37352F] focus-visible:outline-2 focus-visible:outline-ring dark:hover:text-[#D4D4D4]",
                notion.label,
              ),
          className,
        )}
      >
        {variant === "link" ? <CollectIcon aria-hidden className={cn("size-4", notion.icon)} /> : null}
        {label}
      </button>
      <CreatePostModal open={open} onOpenChange={setOpen} workspaceSlug={subdomain} boardSlug={subdomain} />
    </>
  );
}
