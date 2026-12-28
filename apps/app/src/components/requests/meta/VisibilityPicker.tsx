"use client";

import React, { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { DomainIcon } from "@/components/global/icons";
import WorkspaceMark from "@/components/global/WorkspaceMark";

const options = [
  { isPrivate: false, label: "Everyone", note: "On your public portal" },
  { isPrivate: true, label: "Team only", note: "Only in this workspace" },
];

/** Who can see a post. A private board hides its posts whatever is picked here. */
export default function VisibilityPicker({
  workspaceSlug,
  isPrivate,
  onSelect,
  boardPublic = true,
  trigger,
}: {
  workspaceSlug: string;
  isPrivate: boolean;
  onSelect: (isPrivate: boolean) => void;
  boardPublic?: boolean;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const selected = !boardPublic || isPrivate;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {options.map(({ label, note, ...option }) => (
            <PopoverListItem
              key={label}
              role="menuitemradio"
              aria-checked={selected === option.isPrivate}
              disabled={!boardPublic && !option.isPrivate}
              onClick={() => {
                setOpen(false);
                onSelect(option.isPrivate);
              }}
              className="disabled:cursor-not-allowed disabled:opacity-50"
            >
              {option.isPrivate ? (
                <WorkspaceMark slug={workspaceSlug} />
              ) : (
                <DomainIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="flex flex-col items-start">
                <span className="text-sm">{label}</span>
                <span className="text-xs text-muted-foreground">
                  {!boardPublic && !option.isPrivate ? "This board is private" : note}
                </span>
              </span>
              {selected === option.isPrivate ? (
                <span className="ml-auto pl-4 text-xs">✓</span>
              ) : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
