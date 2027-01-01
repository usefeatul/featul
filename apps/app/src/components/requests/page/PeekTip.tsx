"use client";

import React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@featul/ui/components/tooltip";

/** Names what a row's OPEN chip does on hover. */
export function PeekTip({ label = "Open in side peek", children }: { label?: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="px-2 py-1.5 text-xs font-medium">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
