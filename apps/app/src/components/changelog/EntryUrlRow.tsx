"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { toUrlSlug } from "@featul/api/shared/slug";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, LoaderIcon } from "@/components/global/icons";
import { ShortcutKey } from "@/components/global/keys";

interface EntryUrlRowProps {
  icon: ReactNode;
  workspaceSlug: string;
  /** Unset until the entry is first saved; the field stays read-only until then. */
  entryId?: string;
  entrySlug: string;
  isPublished: boolean;
  onSaved: (entrySlug: string) => void;
  /** `property` is the bare value, for a page that writes its own label. */
  variant?: "row" | "property";
}

/** Keeps typing natural (a trailing hyphen survives) while only allowing URL-safe characters. */
export function sanitizeTyping(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "");
}

/** The URL row is the field: edit the slug in place, Enter saves, Escape reverts. */
export function EntryUrlRow({
  icon,
  workspaceSlug,
  entryId,
  entrySlug,
  isPublished,
  onSaved,
  variant = "row",
}: EntryUrlRowProps) {
  const [value, setValue] = useState(entrySlug);
  const [isSaving, setIsSaving] = useState(false);

  const next = toUrlSlug(value);
  const changed = Boolean(next) && next !== entrySlug;
  const editable = Boolean(entryId && entrySlug);

  const save = async () => {
    if (!entryId || !changed || isSaving) return;
    setIsSaving(true);
    try {
      await client.changelog.entriesUpdate.$post({
        slug: workspaceSlug,
        entryId,
        entrySlug: next,
      });
      setValue(next);
      onSaved(next);
      toast.success("URL updated");
    } catch (error) {
      toast.error(
        (error as { message?: string })?.message || "Couldn't update the URL",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const field = {
    value: editable ? value : "",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValue(sanitizeTyping(event.target.value)),
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void save();
      } else if (event.key === "Escape") {
        // Puts the saved address back; with nothing to undo, lets go of the field.
        if (value !== entrySlug) setValue(entrySlug);
        else event.currentTarget.blur();
      }
    },
    disabled: !editable || isSaving,
    placeholder: "Set after first save",
    "aria-label": "Entry URL slug",
    // The panel reads this to let Escape revert the edit instead of closing.
    "data-pending-edit": value !== entrySlug || undefined,
    spellCheck: false,
    autoComplete: "off",
    maxLength: 120,
  };
  const trailing = isSaving ? (
    <LoaderIcon className="size-3.5 shrink-0 text-muted-foreground" />
  ) : changed ? (
    <ShortcutKey className="shrink-0">↵</ShortcutKey>
  ) : null;
  const warn = isPublished && changed;

  if (variant === "property") {
    // The address keeps its line; the note takes the next one, so the row grows instead of overlapping.
    return (
      <div className="flex w-full min-w-0 flex-col">
        <label className="flex h-[30px] min-w-0 cursor-text items-center gap-1.5 text-sm">
          <span className="flex min-w-0 flex-1 items-center">
            <span className="shrink-0">/changelog/p/</span>
            <input {...field} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-default" />
          </span>
          {trailing}
        </label>
        {warn ? (
          <p role="status" className="m-0 flex items-start gap-1.5 pb-1 text-[12.5px] leading-[18px] text-[#B7862E] dark:text-[#C9A25A]">
            <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 wrap-break-word">Links shared to /{entrySlug} will stop working.</span>
          </p>
        ) : null}
      </div>
    );
  }

  const warning = warn ? (
    <p className="px-3 pb-2.5 text-[11px] text-amber-600 dark:text-amber-400">
      Links already shared to the old URL will stop working.
    </p>
  ) : null;

  return (
    <div>
      <label
        className={cn(
          "row-highlight flex h-10 w-full items-center gap-2 px-3 text-xs",
          editable && "cursor-text hover:before:bg-muted/40 focus-within:before:bg-muted/40",
        )}
      >
        <span className="text-muted-foreground">{icon}</span>
        <span className="shrink-0 text-muted-foreground">URL</span>
        <span className="ml-auto shrink-0 text-muted-foreground">/p/</span>
        <input
          {...field}
          className="min-w-0 flex-1 bg-transparent font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground disabled:cursor-default"
        />
        {trailing}
      </label>
      {warning}
    </div>
  );
}
