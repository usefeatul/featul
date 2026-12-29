"use client";

import type React from "react";
import { usePathname } from "next/navigation";
import { Copy, EllipsisVertical, ExternalLink } from "@/components/global/icons";

import { Button } from "@featul/ui/components/button";
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator } from "@featul/ui/components/popover";
import { RequestShareAction } from "@/components/subdomain/request/actions/RequestShareAction";
import { toast } from "sonner";
import { DeletePostButton } from "./DeletePostButton";
import { workspaceHost } from "@/config/domain";

const itemClass = "text-sm";

type MenuProps = { postId: string; workspaceSlug: string; title: string; backHref: string; readonly?: boolean; className?: string; /** Needed where the URL is not the request's own, such as the side peek. */ postSlug?: string; /** Replaces the vertical dots. */ icon?: React.ReactNode };

export default function Menu({ postId, workspaceSlug, title, backHref, readonly, className, postSlug: givenSlug, icon }: MenuProps) {
  const pathname = usePathname();
  const postSlug = givenSlug || pathname.split("/").filter(Boolean).at(-1) || "";
  const publicUrl = `https://${workspaceHost(workspaceSlug)}/board/p/${encodeURIComponent(decodeURIComponent(postSlug))}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy the link. Please try again.");
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="plain" className={className} aria-label="More request actions" title="More request actions">
          {icon ?? <EllipsisVertical className="size-[18px]" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" list className="w-fit">
        <PopoverList>
          <PopoverListItem as="a" href={publicUrl} target="_blank" rel="noopener noreferrer" className={itemClass}>
            <ExternalLink className="size-4" />Visit
          </PopoverListItem>
          <RequestShareAction url={publicUrl} title={title} className={itemClass} />
          <PopoverListItem onClick={copyLink} className={itemClass}>
            <Copy className="size-4" /><span>Copy</span>
          </PopoverListItem>
          {!readonly ? <>
            <PopoverSeparator />
            <DeletePostButton postId={postId} workspaceSlug={workspaceSlug} backHref={backHref} className={itemClass} menuItem />
          </> : null}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
