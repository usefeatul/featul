"use client";

import React, { useState } from "react";
import type { Editor } from "@featul/editor";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";

/** What the comment box holds around the caret, for the send row. */
export type BlockState = {
  /** Lists, quotes or code: the comment is more than a line, so send moves below it. */
  hasBlocks: boolean;
  inCode: boolean;
  inList: boolean;
  language: string | null;
};

const BLOCKS = new Set(["bulletList", "orderedList", "blockquote", "codeBlock"]);

export const emptyBlockState: BlockState = { hasBlocks: false, inCode: false, inList: false, language: null };

export function readBlockState(editor: Editor): BlockState {
  let hasBlocks = false;
  editor.state.doc.descendants((node) => {
    if (BLOCKS.has(node.type.name)) hasBlocks = true;
    return !hasBlocks;
  });
  const language = editor.getAttributes("codeBlock").language;
  return {
    hasBlocks,
    inCode: editor.isActive("codeBlock"),
    inList: editor.isActive("listItem"),
    language: typeof language === "string" && language ? language : null,
  };
}

export const sameBlockState = (a: BlockState, b: BlockState) =>
  a.hasBlocks === b.hasBlocks && a.inCode === b.inCode && a.inList === b.inList && a.language === b.language;

const LANGUAGES: { id: string | null; label: string }[] = [
  { id: null, label: "Plain text" },
  { id: "bash", label: "Bash" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "json", label: "JSON" },
  { id: "python", label: "Python" },
  { id: "sql", label: "SQL" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "yaml", label: "YAML" },
];

function languageLabel(id: string | null) {
  return LANGUAGES.find((language) => language.id === id)?.label ?? id ?? "Plain text";
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" width={10} height={10} aria-hidden>
      <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The code block's language, shown while the caret is in one. */
function CodeLanguagePicker({ editor, language }: { editor: Editor; language: string | null }) {
  const [open, setOpen] = useState(false);
  const pick = (id: string | null) => {
    setOpen(false);
    editor.chain().focus().updateAttributes("codeBlock", { language: id }).run();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Code language"
          onMouseDown={(event) => event.preventDefault()}
          className="flex h-[22px] shrink-0 cursor-pointer items-center gap-1 rounded-[4px] bg-[#37352F]/[0.05] px-1.5 text-[11px] text-[#787774] hover:bg-[#37352F]/[0.08] dark:bg-white/[0.04] dark:text-[#9B9B9B] dark:hover:bg-white/[0.07]"
        >
          {languageLabel(language)}
          <Chevron />
        </button>
      </PopoverTrigger>
      <PopoverContent
        list
        className="min-w-0 w-fit"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <PopoverList>
          {LANGUAGES.map((option) => (
            <PopoverListItem
              key={option.label}
              role="menuitemradio"
              aria-checked={option.id === language}
              onClick={() => pick(option.id)}
            >
              <span className="text-sm">{option.label}</span>
              {option.id === language ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl";

/**
 * Under a comment with lists, quotes or code: the code language, how Enter behaves where
 * the caret is, and send. Plain one-line comments keep send beside the line.
 */
export function SendRow({
  editor,
  blocks,
  children,
}: {
  editor: Editor;
  blocks: BlockState;
  /** The send button. */
  children: React.ReactNode;
}) {
  const hint = blocks.inCode
    ? "Enter for a new line · three times to leave"
    : blocks.inList
      ? "Enter for a new item · twice to end the list"
      : "Shift+Enter for a new line";
  return (
    <div className="ml-[34px] flex min-h-6 items-center gap-2">
      {blocks.inCode ? <CodeLanguagePicker editor={editor} language={blocks.language} /> : null}
      <span className="min-w-0 flex-1 truncate text-xs leading-4 text-[#9B9A97] dark:text-[#5A5A5A]">{hint}</span>
      <span className="shrink-0 text-xs leading-4 text-[#9B9A97] dark:text-[#5A5A5A]">{MOD}↵</span>
      {children}
    </div>
  );
}
