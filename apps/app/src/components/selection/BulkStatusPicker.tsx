"use client";

import React from "react";
import { Button } from "@featul/ui/components/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverList,
  PopoverListItem,
} from "@featul/ui/components/popover";
import { BoardIcon as LayersIcon } from "@/components/global/icons";

import { cn } from "@featul/ui/lib/utils";
import { statusOptions } from "@/components/requests/RequestItemSubmenus";
import StatusIcon from "@/components/requests/StatusIcon";

type BulkStatusPickerProps = {
  disabled?: boolean;
  isPending?: boolean;
  onSelect: (status: string) => void;
  /** Replaces the card button's look, for a bar with its own style. */
  className?: string;
};

export function BulkStatusPicker({
  disabled = false,
  isPending = false,
  onSelect,
  className,
}: BulkStatusPickerProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={className ? "plain" : "card"}
          size="sm"
          className={cn(
            className ?? "h-8 gap-1.5 rounded-lg px-3 py-0",
            disabled && "pointer-events-none opacity-40",
          )}
          disabled={disabled || isPending}
          aria-label="Change status of selected posts"
        >
          <LayersIcon className="size-3.5" />
          <span>{isPending ? "Updating…" : "Status"}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent list className="min-w-0 w-fit">
        <PopoverList>
          {statusOptions.map((option) => (
            <PopoverListItem
              key={option.value}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelect(option.value);
              }}
            >
              <StatusIcon status={option.value} className="size-4" />
              <span className="text-sm">{option.label}</span>
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
