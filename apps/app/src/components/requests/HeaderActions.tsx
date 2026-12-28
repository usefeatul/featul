"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "@featul/auth/client";
import { Button } from "@featul/ui/components/button";
import { raisedSurfaceClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { Plus } from "@/components/global/icons";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { getSlugFromPath } from "@/config/nav";
import FiltersAction from "./actions/FiltersAction";
import SearchAction from "./actions/SearchAction";
import TeamFilter from "./TeamFilter";

const actionButtonClass = cn(
  raisedSurfaceClass,
  "h-8 rounded-lg text-accent ring-0 before:hidden hover:text-foreground hover:brightness-[0.98] dark:hover:brightness-125",
);

export default function HeaderActions({ className }: { className?: string }) {
  const pathname = usePathname();
  const workspaceSlug = getSlugFromPath(pathname);
  const { data: session, isPending } = useSession();
  const [createPostOpen, setCreatePostOpen] = useState(false);

  return (
    // On desktop, search and create live in the sidebar, leaving the filters here.
    <div className={cn("ml-auto flex shrink-0 items-center gap-1 lg:ml-0 lg:gap-3", className)}>
      <span className="contents lg:hidden">
      <SearchAction
        className={cn(
          actionButtonClass,
          "w-32 justify-start gap-2 px-2.5 text-xs sm:w-56 [&>span:last-child]:hidden sm:[&>span:last-child]:inline-flex [&_kbd]:rounded-[3px]",
        )}
      />
      </span>
      <FiltersAction
        label="Filter"
        className={cn(
          actionButtonClass,
          "size-8 p-0 lg:h-[34px] lg:w-auto lg:gap-2 lg:rounded-[10px]! lg:px-3.5 lg:text-[13px] lg:font-medium aria-[pressed=false]:lg:text-foreground",
        )}
      />
      <Button
        type="button"
        variant="default"
        size="sm"
        className="h-8 gap-1.5 bg-primary px-2 text-primary-foreground lg:hidden"
        aria-label="Create post"
        title="Create post"
        aria-haspopup="dialog"
        disabled={isPending || !session?.user}
        onClick={() => setCreatePostOpen(true)}
      >
        <Plus className="size-4" />
        <span className="hidden sm:inline">Create post</span>
      </Button>
      <TeamFilter workspaceSlug={workspaceSlug} className="hidden lg:flex" />
      {createPostOpen ? (
        <CreatePostModal
          open={createPostOpen}
          onOpenChange={setCreatePostOpen}
          workspaceSlug={workspaceSlug}
          user={session?.user}
        />
      ) : null}
    </div>
  );
}
