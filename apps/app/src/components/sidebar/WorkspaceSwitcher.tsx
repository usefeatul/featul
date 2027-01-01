"use client";

import { ActionTooltip } from "@/components/global/ActionTooltip";
import React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@featul/ui/components/dropdown-menu";
import { useWorkspaceSwitcher } from "../../hooks/useWorkspaceSwitcher";
import Image from "next/image";
import { getSlugFromPath } from "../../config/nav";
import {
  PlusIcon as MenuAddIcon,
  ChevronDownIcon,
  FeatulLogoIcon,
} from "@/components/global/icons";
import type { Ws } from "../../hooks/useWorkspaceSwitcher";
import { getPlanColorClassName, getPlanLabel } from "@/lib/plan";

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
        <ActionTooltip label={currentName} side="right" off={!collapsed}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "control-radius flex w-fit min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-[9px]! px-2.5 py-1 text-left transition-colors hover:bg-black/[0.05] focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-white/[0.06]",
                collapsed && "mx-auto size-9 justify-center gap-0 p-0",
              )}
              aria-label={
                collapsed ? `Switch workspace: ${currentName}` : undefined
              }
            >
              <span
                className={cn(
                  "flex size-[22px] shrink-0 items-center justify-center overflow-hidden rounded-[0.375rem]",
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
                    className="size-full object-contain"
                    priority
                    unoptimized={currentLogo.startsWith("data:")}
                  />
                ) : (
                  <FeatulLogoIcon className="size-full text-primary" />
                )}
              </span>
              {!collapsed ? (
                <>
                  <span className="truncate text-sm font-medium text-foreground">
                    {currentName}
                  </span>
                  <ChevronDownIcon
                    aria-hidden
                    className="size-3.5 shrink-0 text-foreground"
                  />
                </>
              ) : null}
            </button>
          </DropdownMenuTrigger>
        </ActionTooltip>
        <DropdownMenuContent
          className="w-max min-w-0 max-w-[min(16rem,95vw)]"
          side={collapsed ? "right" : "bottom"}
          align="start"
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
                    const plan = (isCurrent ? currentPlan : w.plan) || "free";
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
                              getPlanColorClassName(plan),
                            )}
                          >
                            {getPlanLabel(plan)}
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
