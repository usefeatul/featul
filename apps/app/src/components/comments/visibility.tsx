"use client";

import { useState } from "react";
import { Button } from "@featul/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { DomainIcon } from "@/components/global/icons";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import { commentActionIconClass } from "./styles";

export default function Visibility({
  workspaceSlug,
  internal,
  onChange,
  disabled,
  forced = false,
}: {
  workspaceSlug: string;
  internal: boolean;
  onChange: (internal: boolean) => void;
  disabled?: boolean;
  forced?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selectedInternal = forced || internal;

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="plain"
          size="xs"
          disabled={disabled}
          aria-label={`Comment visibility: ${selectedInternal ? "Internal" : "Public"}`}
          className={cn(
            commentActionIconClass,
            "h-7 gap-1.5 px-2",
            !selectedInternal && "bg-muted hover:bg-muted dark:bg-muted dark:hover:bg-muted",
            selectedInternal &&
              "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 dark:hover:text-primary-foreground",
          )}
        >
          {selectedInternal ? (
            <WorkspaceMark slug={workspaceSlug} className="size-3.5 text-current!" />
          ) : (
            <DomainIcon className="size-3.5" />
          )}
          <span>{selectedInternal ? "Internal" : "Public"}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent list align="start" side="bottom" avoidCollisions={false}>
        <PopoverList role="group" aria-label="Comment visibility">
          {[
            {
              value: false,
              label: "Public",
              description: "Everyone with access to this post",
              icon: <DomainIcon className="size-3.5 shrink-0" />,
            },
            {
              value: true,
              label: "Internal",
              description: "Workspace members only",
              icon: (
                <WorkspaceMark
                  slug={workspaceSlug}
                  className={cn("size-3.5", selectedInternal && "text-current!")}
                />
              ),
            },
          ].map(({ value, label, description, icon }) => {
            const selected = value === selectedInternal;
            return (
              <PopoverListItem
                key={label}
                type="button"
                aria-pressed={selected}
                disabled={disabled || (forced && !value)}
                title={
                  forced && !value
                    ? "Replies to internal comments stay internal"
                    : description
                }
                className={cn(
                  "text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                  selected && value
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 dark:hover:bg-primary/90"
                    : "text-foreground",
                  selected && !value && "bg-muted/40 dark:bg-muted/30",
                )}
                onClick={() => {
                  onChange(value);
                  setOpen(false);
                }}
              >
                {icon}
                <span>{label}</span>
              </PopoverListItem>
            );
          })}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
