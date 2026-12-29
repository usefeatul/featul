"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@featul/ui/components/dropdown-menu";
import { useWorkspaceSwitcher } from "@/hooks/useWorkspaceSwitcher";
import Image from "next/image";
import { getSlugFromPath } from "@/config/nav";
import {
  PlusIcon as MenuAddIcon,
  WorkspaceSwitcherIcon,
  FeatulLogoIcon,
} from "@/components/global/icons";
import type { Ws } from "@/hooks/useWorkspaceSwitcher";
import { SidebarBadge } from "@/components/sidebar/badge";

import { sidebarLeadSlotClassName, sidebarRowClassName } from "./styles";
import { getPlanColorClassName, getPlanLabel } from "@/lib/plan";
import { raisedSurfaceClass } from "@featul/ui/lib/overlay";

const SIDEBAR_HOVER_ITEM_CLASS =
  "hover:bg-muted dark:hover:bg-white/5 focus:bg-muted dark:focus:bg-black/40 data-[highlighted]:bg-muted dark:data-[highlighted]:bg-black/40";

export default function WorkspaceSwitcher({
  className = "",
  initialWorkspace,
  initialWorkspaces,
  collapsed = false,
}: {
  className?: string;
  initialWorkspace?: Ws | null;
  initialWorkspaces?: Ws[];
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const slug = getSlugFromPath(pathname || "");
  const {
    all,
    currentLogo,
    currentName,
    currentPlan,
    handleSelectWorkspace,
    handleCreateNew,
  } = useWorkspaceSwitcher(
    slug,
    initialWorkspace || null,
    initialWorkspaces || [],
  );

  const onSelectWorkspace = React.useCallback(
    (targetSlug: string) => {
      setOpen(false);
      handleSelectWorkspace(targetSlug);
    },
    [handleSelectWorkspace],
  );
  const onCreateNew = React.useCallback(() => {
    setOpen(false);
    handleCreateNew();
  }, [handleCreateNew]);

  return (
    <div className={cn(className)}>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              sidebarRowClassName,
              "cursor-pointer text-left transition-colors hover:bg-muted dark:hover:bg-white/5",
              collapsed &&
                "mx-auto size-9 w-9 flex-none justify-center gap-0 px-0 py-0",
            )}
            aria-label={
              collapsed ? `Switch workspace: ${currentName}` : undefined
            }
            title={collapsed ? currentName : undefined}
          >
            <span
              className={cn(
                sidebarLeadSlotClassName,
                "overflow-hidden rounded-lg",
                collapsed && "size-6",
              )}
            >
              {currentLogo ? (
                <Image
                  key={currentLogo}
                  src={currentLogo}
                  alt=""
                  width={24}
                  height={24}
                  sizes="24px"
                  className="size-6 object-contain"
                  priority
                  unoptimized={currentLogo.startsWith("data:")}
                />
              ) : (
                <FeatulLogoIcon className="size-6 text-primary" />
              )}
            </span>
            {!collapsed ? (
              <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                <span className="truncate text-sm font-medium leading-none text-foreground">
                  {currentName}
                </span>
              </div>
            ) : null}
            {!collapsed ? (
              <span className="ml-auto flex shrink-0 items-center gap-1">
                <span
                  className={cn(
                    raisedSurfaceClass,
                    "rounded-md px-1.5 py-[3px] text-[11px] font-medium leading-none",
                    getPlanColorClassName(currentPlan),
                  )}
                >
                  {getPlanLabel(currentPlan, true)}
                </span>
                <SidebarBadge>
                  <WorkspaceSwitcherIcon className="size-3 text-neutral-600 dark:text-neutral-300" />
                </SidebarBadge>
              </span>
            ) : null}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-46 max-w-[95vw]"
          side={collapsed ? "right" : "bottom"}
          align={collapsed ? "start" : "center"}
          sideOffset={collapsed ? 12 : 8}
          withBackdrop
        >
          {all.length === 0 ? (
            <DropdownMenuItem disabled>No workspaces yet</DropdownMenuItem>
          ) : (
            <div className="flex flex-col">
              <div className="max-h-[200px] overflow-y-auto overflow-x-hidden scrollbar-hide">
                <div className="flex flex-col gap-1 pb-1">
                  {all.map((w) => {
                    const isCurrent = w.slug === slug;
                    const logoUrl: string | null = isCurrent
                      ? currentLogo
                      : (w.logo ?? null);
                    const name = isCurrent ? currentName : w.name;
                    return (
                      <DropdownMenuItem
                        key={w.slug}
                        onSelect={() => onSelectWorkspace(w.slug)}
                        className={cn(
                          "flex items-center gap-3 px-2 py-2 cursor-pointer",
                          SIDEBAR_HOVER_ITEM_CLASS,
                          isCurrent && "bg-muted dark:bg-black/40",
                        )}
                      >
                        {logoUrl ? (
                          <div className="relative w-8 h-8 shrink-0 rounded-lg bg-muted border ring-1 ring-border overflow-hidden">
                            <Image
                              key={logoUrl}
                              src={logoUrl}
                              alt={name}
                              fill
                              sizes="32px"
                              className="object-cover"
                              unoptimized={logoUrl.startsWith("data:")}
                            />
                          </div>
                        ) : (
                          <div className="flex w-8 h-8 shrink-0 items-center justify-center rounded-lg bg-muted border ring-1 ring-border">
                            <FeatulLogoIcon className="size-5 text-primary" />
                          </div>
                        )}
                        <div className="flex flex-col overflow-hidden">
                          <span className="truncate text-sm font-medium">
                            {name}
                          </span>
                          <span
                            className={cn(
                              "text-xs",
                              getPlanColorClassName(w.plan || "free"),
                            )}
                          >
                            {getPlanLabel(w.plan || "free")}
                          </span>
                        </div>
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-col gap-1 pt-1 border-t border-border -mx-2 px-2">
                <DropdownMenuItem
                  onSelect={onCreateNew}
                  className={cn(
                    "flex items-center gap-3 px-2 py-2 cursor-pointer",
                    SIDEBAR_HOVER_ITEM_CLASS,
                  )}
                >
                  <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
                    <MenuAddIcon className="size-5 text-muted-foreground" />
                  </div>
                  <span className="truncate text-sm font-medium">
                    Add workspace
                  </span>
                </DropdownMenuItem>
              </div>
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
