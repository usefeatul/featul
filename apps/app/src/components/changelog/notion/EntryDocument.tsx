"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { ImageIcon, LoaderIcon } from "@/components/global/icons";
import { EditableTitle } from "@/components/requests/page/editable";
import { notion } from "@/components/requests/page/notion";
import { IMAGE_UPLOAD_CONTENT_TYPES } from "@featul/api/upload/policy";
import { useCoverUpload } from "../CoverImageUploader";
import { peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { LinkedRequests } from "./LinkedRequests";
import { EntryProperties, type EntryPropertiesProps } from "./EntryProperties";

const coverButton = cn(
  "h-7 cursor-pointer rounded-[5px] border border-[#E3E2E0] bg-white px-2 text-xs shadow-sm dark:border-white/10 dark:bg-[#252525]",
  notion.label,
);

type EntryDocumentProps = EntryPropertiesProps & {
  title: string;
  onTitleChange: (title: string) => void;
  /** Return in the title moves on to the text. */
  onTitleEnter: () => void;
  autoFocusTitle?: boolean;
  coverImage: string | null;
  onCoverChange: (url: string | null) => void;
  /** The text editor. */
  children: ReactNode;
};

/** The entry as a Notion page, the same in the side peek and on its own: cover, icon, title, properties, then the text. */
export function EntryDocument({
  title,
  onTitleChange,
  onTitleEnter,
  autoFocusTitle,
  coverImage,
  onCoverChange,
  children,
  ...properties
}: EntryDocumentProps) {
  const { workspaceSlug } = properties;
  const inputRef = useRef<HTMLInputElement>(null);
  const { isUploading, handleUpload } = useCoverUpload(workspaceSlug, onCoverChange);
  const pick = () => inputRef.current?.click();

  return (
    <div
      className={cn("flex min-h-full flex-col pb-28", notion.font)}
      // An image dropped on the page, outside the text, becomes the cover.
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (event.defaultPrevented && (event.target as HTMLElement).closest(".ProseMirror")) return;
        const file = event.dataTransfer.files?.[0];
        if (!file) return;
        event.preventDefault();
        void handleUpload(file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD_CONTENT_TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleUpload(file);
          event.target.value = "";
        }}
      />
      {coverImage ? (
        <div className="group/cover relative h-28 w-full shrink-0">
          <img src={coverImage} alt="Cover" className="size-full object-cover" />
          <div className="absolute right-3 bottom-3 flex gap-1.5 opacity-0 transition-opacity group-focus-within/cover:opacity-100 group-hover/cover:opacity-100">
            <button type="button" onClick={pick} disabled={isUploading} className={coverButton}>
              {isUploading ? "Uploading…" : "Change cover"}
            </button>
            <button type="button" onClick={() => onCoverChange(null)} className={coverButton}>
              Remove
            </button>
          </div>
        </div>
      ) : null}
      <div className={cn(peekColumn, "flex flex-1 flex-col")}>
        <div className={cn("group/top", coverImage && "pt-6")}>
          {/* As tall as the space above any page's title, so this one lines up with the others. */}
          {coverImage ? null : (
            <div className="flex h-[26px] items-center">
              <button
                type="button"
                onClick={pick}
                disabled={isUploading}
                className={cn(
                  "-ml-1.5 flex h-7 cursor-pointer items-center gap-1.5 rounded-[5px] px-1.5 text-sm transition-opacity focus-visible:opacity-100 group-hover/top:opacity-100",
                  isUploading ? "opacity-100" : "opacity-0 max-lg:opacity-100",
                  notion.faint,
                  notion.hover,
                )}
              >
                {isUploading ? <LoaderIcon className="size-4" /> : <ImageIcon className="size-4" />}
                {isUploading ? "Uploading cover…" : "Add cover"}
              </button>
            </div>
          )}
          <EditableTitle
            value={title}
            onChange={onTitleChange}
            onEnter={onTitleEnter}
            onFocusChange={() => undefined}
            autoFocus={autoFocusTitle}
            // Sizes to a long title before the script that would resize it has run.
            className={cn(peekTitleClass, "[field-sizing:content]", coverImage && "mt-3", notion.text)}
          />
        </div>
        <div className="pt-4 pb-3">
          <EntryProperties {...properties} />
        </div>
        <hr className={cn("m-0 border-0 border-t", notion.divider)} />
        <div className="pt-4 pb-1">
          <LinkedRequests
            key={properties.entryId}
            workspaceSlug={workspaceSlug}
            ids={properties.relatedPostIds}
            onChange={properties.onRelatedChange}
          />
        </div>
        <div className="flex-1 pt-4 [&_.ProseMirror]:border-none [&_.ProseMirror]:outline-none [&_.ProseMirror:focus]:ring-0">
          {children}
        </div>
      </div>
    </div>
  );
}
