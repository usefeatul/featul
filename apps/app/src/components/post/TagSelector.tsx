"use client";

import React, { useState } from "react";
import { Button } from "@featul/ui/components/button";
import { TagIcon } from "@/components/global/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverList,
  PopoverListItem,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";

import type { TagSummary } from "@/types/post";

interface TagSelectorProps {
  availableTags: TagSummary[];
  selectedTags: string[];
  onToggleTag: (tagId: string) => void;
  className?: string;
  /** Text on the button while no tag is picked. */
  emptyLabel?: string;
}

export function TagSelector({
  availableTags,
  selectedTags,
  onToggleTag,
  className,
  emptyLabel = "Tags",
}: TagSelectorProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="plain"
          size="sm"
          className={cn(
            "toolbar-item h-8 gap-1.5 rounded-none border-0 bg-transparent px-2.5 text-xs font-medium text-muted-foreground shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:bg-transparent dark:hover:bg-white/5",
            open && "bg-black/5 text-foreground dark:bg-white/5",
            className,
          )}
        >
          <TagIcon className="size-3.5" />
          <span>{selectedTags.length > 0 ? `${selectedTags.length} tag${selectedTags.length > 1 ? "s" : ""}` : emptyLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-fit" align="start" list>
        {availableTags.length === 0 ? (
          <div className="p-2 text-xs text-muted-foreground">No tags available</div>
        ) : (
          <PopoverList>
            {availableTags.map((tag) => (
              <PopoverListItem
                key={tag.id}
                role="menuitemcheckbox"
                aria-checked={selectedTags.includes(tag.id)}
                onClick={() => onToggleTag(tag.id)}
              >
                <span className="text-sm truncate max-w-[140px]">{tag.name}</span>
                {selectedTags.includes(tag.id) ? (
                  <span className="ml-auto text-xs">✓</span>
                ) : null}
              </PopoverListItem>
            ))}
          </PopoverList>
        )}
      </PopoverContent>
    </Popover>
  );
}
