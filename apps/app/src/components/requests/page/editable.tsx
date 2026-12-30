"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  EditorContent,
  EditorContext,
  parseDescriptionMarkdown,
  useDescriptionEditor,
  type Editor,
  type JSONContent,
} from "@featul/editor";
import { cn } from "@featul/ui/lib/utils";
import { CommentBubbleMenu } from "@/components/comments/RichCommentForm";
import { descriptionCommands, slashIcons, useCommentSlash, type SlashCommand } from "@/components/comments/slash";
import { notion } from "./notion";
import type { SaveStatus } from "./autosave";

/** Plain descriptions open as one paragraph per line, so nothing reads as markdown by accident. */
function plainToDoc(text: string): JSONContent {
  return {
    type: "doc",
    content: text.split("\n").map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : [],
    })),
  };
}

/** The editor's first content: markdown as is, plain text line by line. */
export function descriptionDoc(content: string | null, markdown: boolean): JSONContent | string {
  if (!content) return "";
  return markdown ? parseDescriptionMarkdown(content) : plainToDoc(content.replace(/\n{2,}/g, "\n"));
}

export function readDescription(editor: Editor) {
  return editor.isEmpty ? "" : editor.getMarkdown().trim();
}

/** The page title, always editable. Enter moves to the description, Escape lets go. */
export function EditableTitle({
  value,
  onChange,
  onEnter,
  onFocusChange,
  className,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  onFocusChange: (focused: boolean) => void;
  className?: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the text, like a heading would.
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(field);
    return () => observer.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      aria-label="Title"
      placeholder="Untitled"
      spellCheck
      autoFocus={autoFocus}
      onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, " "))}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onEnter();
        } else if (event.key === "Escape") {
          event.currentTarget.blur();
        }
      }}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      className={cn(
        "block w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none placeholder:text-[#E1E1DF] dark:placeholder:text-[#3F3F3F]",
        className,
      )}
    />
  );
}

/**
 * The description, always editable, Notion style: no box, "/" for blocks, a selection bar
 * for bold, italic, strike, code and links. Saved as markdown.
 */
export function EditableDescription({
  initialContent,
  editorRef,
  onChange,
  onFocusChange,
  onAddImage,
}: {
  initialContent: JSONContent | string;
  editorRef: React.RefObject<Editor | null>;
  onChange: (markdown: string) => void;
  onFocusChange: (focused: boolean) => void;
  /** Adds an image to the request's gallery; offered in the "/" menu when set. */
  onAddImage?: () => void;
}) {
  const commands = useMemo<SlashCommand[]>(
    () => [
      ...descriptionCommands,
      ...(onAddImage
        ? [
            {
              id: "image",
              group: "Insert" as const,
              label: "Image",
              keywords: "picture photo screenshot upload",
              icon: slashIcons.image,
              run: () => onAddImage(),
            },
          ]
        : []),
    ],
    [onAddImage],
  );
  const slash = useCommentSlash(commands);
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocusChange);
  useEffect(() => {
    onChangeRef.current = onChange;
    onFocusRef.current = onFocusChange;
  });

  const editor = useDescriptionEditor({
    content: initialContent,
    placeholder: "Add a description, or type / for blocks…",
    linePlaceholder: "Type / for blocks",
    editorProps: {
      attributes: {
        class: cn("description-rich min-h-[26px] py-[3px]", notion.text),
        "aria-label": "Description",
      },
    },
    onUpdate: ({ editor }) => onChangeRef.current(readDescription(editor)),
    onFocus: () => onFocusRef.current(true),
    onBlur: () => onFocusRef.current(false),
    onDone: () => editorRef.current?.commands.blur(),
    slash: slash.bridge,
  });

  useEffect(() => {
    slash.editorRef.current = editor;
    editorRef.current = editor;
  }, [editor, editorRef, slash.editorRef]);

  return (
    <EditorContext.Provider value={{ editor }}>
      <div className="min-w-0 cursor-text">
        <EditorContent editor={editor} />
        {editor ? <CommentBubbleMenu /> : null}
      </div>
      {slash.menu}
    </EditorContext.Provider>
  );
}

const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl+";

/** How long "Saved just now" stays after a save once you've stopped editing. */
const SAVED_LINGER = 2500;

/**
 * One faint line under the description: save state while it matters, and the keys you need
 * while you're editing. It keeps its height so nothing below jumps.
 */
export function EditFooter({
  status,
  problem,
  editing,
  editingTitle,
  onRetry,
}: {
  status: SaveStatus;
  problem: string | null;
  editing: boolean;
  editingTitle: boolean;
  onRetry: () => void;
}) {
  const [lingering, setLingering] = useState(false);
  useEffect(() => {
    if (status !== "saved") return;
    setLingering(true);
    const timer = setTimeout(() => setLingering(false), SAVED_LINGER);
    return () => clearTimeout(timer);
  }, [status]);

  const parts: React.ReactNode[] = [];
  if (problem) parts.push(<span key="problem" className="text-[#EB5757]">{problem}</span>);
  if (status === "saving") parts.push("Saving…");
  else if (status === "error")
    parts.push(
      <span key="error" className="text-[#EB5757]">
        Couldn&apos;t save ·{" "}
        <button type="button" onClick={onRetry} className="cursor-pointer underline underline-offset-2">
          Retry
        </button>
      </span>,
    );
  else if (status === "saved" && (editing || lingering)) parts.push("Saved just now");
  if (editing) {
    if (editingTitle) parts.push("Enter for the description", "Esc to finish");
    else parts.push("/ for blocks", `${MOD}B bold`, "Esc to finish");
  }

  return (
    <div
      aria-live="polite"
      className={cn("flex h-[18px] items-center gap-2 text-[13px] leading-[18px] transition-opacity", notion.faint)}
    >
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 ? <span className={notion.placeholder}>·</span> : null}
          {part}
        </React.Fragment>
      ))}
    </div>
  );
}
