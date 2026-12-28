"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { ChevronDownIcon } from "@/components/global/icons";
import { sidebarSectionLabelClassName } from "./styles";

export default function SidebarSection({
  title,
  trailing,
  children,
  className = "",
  collapsed = false,
  open = true,
  onToggle,
}: {
  open?: boolean;
  /** Makes the title fold its rows away. */
  onToggle?: () => void;
  title?: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  collapsed?: boolean;
}) {
  // The icon rail has no titles to reopen from, so it always shows every row.
  const showRows = collapsed || open;

  return (
    <div
      className={cn(collapsed ? "px-1.5 py-2" : "px-3 py-2", className)}
    >
      {title && !collapsed ? (
        <div className={cn(sidebarSectionLabelClassName, showRows && "mb-1")}>
          {onToggle ? (
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={open}
              className="flex min-w-0 cursor-pointer items-center gap-1 rounded-md transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="truncate">{title}</span>
              <ChevronDownIcon
                aria-hidden
                className={cn("size-3.5 shrink-0", !open && "-rotate-90")}
              />
            </button>
          ) : (
            <span className="min-w-0 flex-1 truncate">{title}</span>
          )}
          {trailing}
        </div>
      ) : null}
      {showRows ? (
        <div className={collapsed ? "space-y-2" : "space-y-1"}>{children}</div>
      ) : null}
    </div>
  );
}
