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
import type { Board } from "@/types/board";
import BoardDot from "@/components/global/BoardDot";

export default function BoardPicker({
  workspaceSlug,
  postId,
  value,
  onChange,
  className,
  trigger,
}: {
  workspaceSlug: string;
  postId: string;
  value: { name: string; slug: string };
  onChange: (v: { name: string; slug: string; isPublic?: boolean; isVisible?: boolean }) => void;
  className?: string;
  /** Replaces the default chip. */
  trigger?: React.ReactElement;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [boards, setBoards] = React.useState<Board[]>([]);

  React.useEffect(() => {
    let mounted = true;
    client.board.settingsByWorkspaceSlug
      .$get({ slug: workspaceSlug })
      .then(async (res) => {
        if (!mounted) return;
        const data = (await res.json().catch(() => ({ boards: [] }))) as {
          boards?: Board[];
        };
        const rows = (data?.boards || []).map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          isPublic: b.isPublic,
          isVisible: b.isVisible,
        }));
        const filtered = rows.filter(
          (b) => b.slug !== "roadmap" && b.slug !== "changelog",
        );
        setBoards(filtered);
      });
    return () => {
      mounted = false;
    };
  }, [workspaceSlug]);

  const select = async ({ slug, name, isPublic, isVisible }: Board) => {
    if (saving) return;
    setSaving(true);
    try {
      await client.board.updatePostBoard.$post({ postId, boardSlug: slug });
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] });
      onChange({ name, slug, isPublic, isVisible });
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const popover = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            variant="plain"
            size="sm"
            className={cn(
              toolbarItemClass,
              "h-8 gap-1.5 px-2.5 text-xs font-medium",
              className,
            )}
          >
            <BoardDot boardSlug={value?.slug} />
            <span>{value?.name || "Board"}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent list className="w-fit">
        <PopoverList>
          {boards.map((b) => (
            <PopoverListItem
              key={b.slug}
              role="menuitemradio"
              aria-checked={value?.slug === b.slug}
              onClick={() => select(b)}
            >
              <BoardDot boardSlug={b.slug} />
              <span className="text-sm">{b.name}</span>
              {value?.slug === b.slug ? (
                <span className="ml-auto text-xs">✓</span>
              ) : null}
            </PopoverListItem>
          ))}
        </PopoverList>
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
