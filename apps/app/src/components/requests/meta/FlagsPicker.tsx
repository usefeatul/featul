"use client";

import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@featul/ui/components/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverList,
  PopoverListItem,
} from "@featul/ui/components/popover";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import { Toolbar, toolbarItemClass } from "@featul/ui/components/toolbar";
import {
  type RequestFlagKey,
  type RequestFlags,
} from "@/types/request";
import {
  REQUEST_FLAG_VISUALS,
  getActiveRequestFlags,
} from "@/components/global/flag-visuals";
import { CheckIcon, FlagIcon } from "@/components/global/icons";
import { ActionTooltip } from "@/components/global/ActionTooltip";

export default function FlagsPicker({
  postId,
  value,
  onChange,
  className,
  iconOnly,
  trigger,
}: {
  postId: string;
  value: RequestFlags;
  onChange: (v: RequestFlags) => void;
  className?: string;
  /** Hide the "Flags" label until a flag is set. */
  iconOnly?: boolean;
  /** Replaces the default chip. */
  trigger?: React.ReactElement;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const toggle = async (key: RequestFlagKey) => {
    if (saving) return;
    setSaving(true);
    try {
      const patch: RequestFlags = { [key]: !value[key] };
      await client.board.updatePostMeta.$post({ postId, ...patch });
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] });
      onChange({ ...value, ...patch });
    } finally {
      setSaving(false);
    }
  };

  const activeFlags = getActiveRequestFlags(value);
  const label =
    activeFlags.length === 0
      ? "Flags"
      : activeFlags.length === 1
        ? (activeFlags.at(0)?.label ?? "Flags")
        : `${activeFlags.length} flags`;

  const triggerNode = (
        <PopoverTrigger asChild>
          {trigger ?? (<Button
            type="button"
            variant="plain"
            size="sm"
            className={cn(
              toolbarItemClass,
              "h-8 gap-1.5 px-2.5 text-xs font-medium",
              saving && "opacity-70 cursor-wait",
              className,
            )}
            aria-label="Manage flags"
            disabled={saving}
          >
            <FlagIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className={cn("max-w-[140px] truncate", iconOnly && activeFlags.length === 0 && "sr-only")}>{label}</span>
          </Button>)}
        </PopoverTrigger>
  );

  const popover = (
      <Popover open={open} onOpenChange={setOpen}>
        {iconOnly && !trigger ? <ActionTooltip label="Manage flags">{triggerNode}</ActionTooltip> : triggerNode}
      <PopoverContent list className="min-w-0 w-fit">
        <FlagMenuList flags={REQUEST_FLAG_VISUALS} value={value} onToggle={toggle} />
      </PopoverContent>
      </Popover>
  );

  if (trigger) return popover;
  return (
    <Toolbar variant="plain" size="sm" className="w-fit rounded-lg border-0 bg-black/5 dark:bg-white/5">
      {popover}
    </Toolbar>
  );
}

/** The flags as menu rows: an icon tile, the name over what it does, and a tick when on. */
export function FlagMenuList<K extends string>({
  flags,
  value,
  onToggle,
}: {
  flags: ReadonlyArray<{
    key: K;
    label: string;
    description: string;
    Icon: React.FC<React.SVGProps<SVGSVGElement>>;
    iconClass: string;
  }>;
  value: Partial<Record<K, boolean>>;
  onToggle: (key: K) => void;
}) {
  return (
    <PopoverList>
      {flags.map((flag) => {
        const isChecked = !!value[flag.key];
        return (
          <PopoverListItem
            key={flag.key}
            role="menuitemcheckbox"
            aria-checked={isChecked}
            onClick={() => onToggle(flag.key)}
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-[5px] bg-black/[0.04] dark:bg-white/[0.06]">
              <flag.Icon
                width={14}
                height={14}
                className={`size-3.5 shrink-0 fill-current ${flag.iconClass}`}
              />
            </span>
            <span className="ml-1 flex min-w-0 flex-col">
              <span className="text-sm leading-[18px]">{flag.label}</span>
              <span className="text-xs leading-[15px] text-muted-foreground">{flag.description}</span>
            </span>
            <span className="ml-auto flex shrink-0 items-center pl-4">
              <CheckIcon
                aria-hidden
                strokeWidth={2.25}
                className={cn("size-4 shrink-0", !isChecked && "invisible")}
              />
            </span>
          </PopoverListItem>
        );
      })}
    </PopoverList>
  );
}
