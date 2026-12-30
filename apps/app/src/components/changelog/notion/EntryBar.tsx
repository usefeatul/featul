"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CalendarDays, Copy, ChangelogDraftIcon, ChangelogPublishedIcon, SparklesIcon, TrashIcon } from "@/components/global/icons";
import { barButtonClass } from "@/components/requests/page/RequestBar";
import { DotsIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { ChangelogDeleteDialog } from "../ChangelogDeleteDialog";
import { SchedulePicker } from "./SchedulePicker";

const textButton = cn(
  "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.text,
  notion.hover,
);

/** Publishing emails subscribers, so it takes a second click. */
function PublishButton({
  scheduledAt,
  onPublish,
  onSchedule,
}: {
  scheduledAt: Date | null;
  onPublish: () => void;
  onSchedule: (date: Date | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const close = () => {
    setOpen(false);
    setPicking(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPicking(false);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="ml-1 flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] bg-[#2383E2] px-3 text-sm font-medium text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-ring"
        >
          Publish
        </button>
      </PopoverTrigger>
      {picking ? (
        <PopoverContent unstyled align="end" collisionPadding={8} className="w-auto">
          <SchedulePicker scheduledAt={scheduledAt} onSchedule={onSchedule} onDone={close} />
        </PopoverContent>
      ) : (
        <PopoverContent list align="end" className="w-fit min-w-0">
          <PopoverList>
            <PopoverListItem
              role="menuitem"
              onClick={() => {
                onPublish();
                close();
              }}
            >
              <ChangelogPublishedIcon className="size-4" />
              <span className="text-sm">Publish now</span>
            </PopoverListItem>
            <PopoverListItem role="menuitem" onClick={() => setPicking(true)}>
              <CalendarDays className="size-4" />
              <span className="text-sm">{scheduledAt ? "Change schedule" : "Schedule"}</span>
            </PopoverListItem>
          </PopoverList>
          <p className="border-t border-border/50 px-3 py-2 text-[11px] text-muted-foreground">
            Publishing emails your subscribers.
          </p>
        </PopoverContent>
      )}
    </Popover>
  );
}

type EntryBarProps = {
  /** Close and step buttons in the peek; the status on the full page. */
  leading: ReactNode;
  workspaceSlug: string;
  /** Unset until a new entry is first saved. */
  entryId?: string;
  isDraft: boolean;
  scheduledAt: Date | null;
  isSaving: boolean;
  isDirty: boolean;
  /** Say "Saved" when there is nothing to write. */
  showSaved?: boolean;
  onSave: () => void;
  /** The entry's address on the public changelog. */
  publicUrl: string;
  onAskAi?: () => void;
  askAiClassName?: string;
  onPublish: () => void;
  onUnpublish: () => void;
  onSchedule: (date: Date | null) => void;
  onDeleted: () => void;
  /** Draw the actions without letting them be used, while the entry is still loading. */
  inertActions?: boolean;
};

/** The bar above an entry: where it is, whether it's saved, and what can be done with it. */
export function EntryBar({
  leading,
  workspaceSlug,
  entryId,
  isDraft,
  scheduledAt,
  isSaving,
  isDirty,
  showSaved = false,
  onSave,
  publicUrl,
  onAskAi,
  askAiClassName,
  onPublish,
  onUnpublish,
  onSchedule,
  onDeleted,
  inertActions,
}: EntryBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hasPage = !isDraft && Boolean(entryId);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const menuItem = (icon: ReactNode, label: string, run: () => void, destructive = false) => (
    <PopoverListItem
      role="menuitem"
      onClick={() => {
        setMenuOpen(false);
        run();
      }}
      className={cn(destructive && "text-destructive")}
    >
      {icon}
      <span className="text-sm">{label}</span>
    </PopoverListItem>
  );

  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4", notion.font)}>
      {leading}
      <div className="flex-1" />
      <div className="contents" inert={inertActions}>
      <span role="status" aria-live="polite" className={cn("shrink-0 pr-1 text-[13px]", notion.faint)}>
        {isSaving ? (
          "Saving…"
        ) : isDirty ? (
          <button type="button" onClick={onSave} title="Save now" className={cn(textButton, "text-[13px]", notion.faint)}>
            Unsaved
          </button>
        ) : showSaved && entryId ? (
          "Saved"
        ) : null}
      </span>
      {onAskAi ? (
        <button type="button" onClick={onAskAi} className={cn(textButton, askAiClassName)}>
          <SparklesIcon aria-hidden className="size-3.5" />
          Ask AI
        </button>
      ) : null}
      {hasPage ? (
        <a href={publicUrl} target="_blank" rel="noreferrer" className={textButton}>
          View page
        </a>
      ) : null}
      {isDraft ? <PublishButton scheduledAt={scheduledAt} onPublish={onPublish} onSchedule={onSchedule} /> : null}
      {entryId ? (
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <button type="button" aria-label="More actions" className={barButtonClass}>
              <DotsIcon />
            </button>
          </PopoverTrigger>
          <PopoverContent list align="end" className="w-fit min-w-0">
            <PopoverList>
              {hasPage ? menuItem(<Copy className="size-4" />, "Copy link", () => void copyLink()) : null}
              {!isDraft ? menuItem(<ChangelogDraftIcon className="size-4" />, "Unpublish", onUnpublish) : null}
              {isDraft && scheduledAt
                ? menuItem(<CalendarDays className="size-4" />, "Remove schedule", () => onSchedule(null))
                : null}
              {!isDraft || scheduledAt ? <PopoverSeparator /> : null}
              {menuItem(<TrashIcon className="size-4" />, "Delete", () => setConfirmDelete(true), true)}
            </PopoverList>
          </PopoverContent>
        </Popover>
      ) : null}
      </div>
      {entryId ? (
        <ChangelogDeleteDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          workspaceSlug={workspaceSlug}
          entryId={entryId}
          onSuccess={onDeleted}
        />
      ) : null}
    </div>
  );
}
