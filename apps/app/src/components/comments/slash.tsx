"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CommentSlashBridge, CommentSlashState, Editor } from "@featul/editor";
import { cn } from "@featul/ui/lib/utils";

export type SlashCommand = {
  id: string;
  group: "Format" | "Insert";
  label: string;
  keywords?: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: (editor: Editor) => void;
};

const stroke = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

function Glyph({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={13} height={13} aria-hidden>
      {children}
    </svg>
  );
}

export const slashIcons = {
  text: (
    <Glyph>
      <path d="M5 6h14M12 6v13" {...stroke} />
    </Glyph>
  ),
  heading: (
    <Glyph>
      <path d="M6 5v14M18 5v14M6 12h12" {...stroke} />
    </Glyph>
  ),
  subheading: (
    <Glyph>
      <path d="M4 6v12M12 6v12M4 12h8M15.5 11c.5-1 1.6-1.5 2.6-1.2 1.2.4 1.5 1.9.6 2.8L15.5 17h4.5" {...stroke} strokeWidth={1.8} />
    </Glyph>
  ),
  divider: (
    <Glyph>
      <path d="M4 12h16" {...stroke} />
    </Glyph>
  ),
  bullet: (
    <Glyph>
      <circle cx="5" cy="7" r="1.6" fill="currentColor" />
      <circle cx="5" cy="17" r="1.6" fill="currentColor" />
      <path d="M10 7h10M10 17h10" {...stroke} />
    </Glyph>
  ),
  numbered: (
    <Glyph>
      <path d="M4 5h2v5M4 10h4M4 14.5c.6-.6 1.4-.9 2-.5.8.5.6 1.5-.2 2.2L4 18h4M11 7h9M11 17h9" {...stroke} strokeWidth={1.8} />
    </Glyph>
  ),
  quote: (
    <Glyph>
      <path d="M5 5v14M10 8h9M10 12h9M10 16h6" {...stroke} />
    </Glyph>
  ),
  code: (
    <Glyph>
      <path d="m8 7-5 5 5 5M16 7l5 5-5 5" {...stroke} />
    </Glyph>
  ),
  mention: (
    <Glyph>
      <circle cx="12" cy="12" r="3.5" {...stroke} />
      <path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7" {...stroke} />
    </Glyph>
  ),
  image: (
    <Glyph>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" {...stroke} />
      <circle cx="9" cy="10" r="1.6" fill="currentColor" />
      <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" {...stroke} />
    </Glyph>
  ),
  lock: (
    <Glyph>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" {...stroke} />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...stroke} />
    </Glyph>
  ),
  globe: (
    <Glyph>
      <circle cx="12" cy="12" r="8.5" {...stroke} />
      <path d="M3.5 12h17M12 3.5c2.5 2.3 3.5 5.3 3.5 8.5s-1 6.2-3.5 8.5c-2.5-2.3-3.5-5.3-3.5-8.5s1-6.2 3.5-8.5" {...stroke} strokeWidth={1.8} />
    </Glyph>
  ),
  mic: (
    <Glyph>
      <rect x="9" y="3" width="6" height="11" rx="3" {...stroke} />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" {...stroke} />
    </Glyph>
  ),
};

/** Lists, quote and code: the block commands every comment box offers. */
export const formatCommands: SlashCommand[] = [
  {
    id: "bullet",
    group: "Format",
    label: "Bulleted list",
    keywords: "ul unordered points",
    shortcut: "-",
    icon: slashIcons.bullet,
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: "numbered",
    group: "Format",
    label: "Numbered list",
    keywords: "ol ordered steps",
    shortcut: "1.",
    icon: slashIcons.numbered,
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: "quote",
    group: "Format",
    label: "Quote",
    keywords: "blockquote citation",
    shortcut: '"',
    icon: slashIcons.quote,
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: "code",
    group: "Format",
    label: "Code",
    keywords: "snippet log pre",
    shortcut: "```",
    icon: slashIcons.code,
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
];

/** Descriptions add text, headings and a divider around the comment blocks. */
export const descriptionCommands: SlashCommand[] = [
  {
    id: "text",
    group: "Format",
    label: "Text",
    keywords: "paragraph plain body",
    icon: slashIcons.text,
    run: (editor) => editor.chain().focus().setParagraph().run(),
  },
  {
    id: "heading",
    group: "Format",
    label: "Heading",
    keywords: "title h2 section",
    shortcut: "##",
    icon: slashIcons.heading,
    run: (editor) => editor.chain().focus().setHeading({ level: 2 }).run(),
  },
  {
    id: "subheading",
    group: "Format",
    label: "Subheading",
    keywords: "title h3 small",
    shortcut: "###",
    icon: slashIcons.subheading,
    run: (editor) => editor.chain().focus().setHeading({ level: 3 }).run(),
  },
  ...formatCommands,
  {
    id: "divider",
    group: "Format",
    label: "Divider",
    keywords: "hr rule line separator",
    shortcut: "---",
    icon: slashIcons.divider,
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
];

export const mentionCommand: SlashCommand = {
  id: "mention",
  group: "Insert",
  label: "Mention a teammate",
  keywords: "person member user notify at",
  shortcut: "@",
  icon: slashIcons.mention,
  run: (editor) => editor.chain().focus().insertContent("@").run(),
};

function matches(command: SlashCommand, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return `${command.label} ${command.keywords ?? ""}`.toLowerCase().includes(q);
}

/**
 * Wires the editor's "/" trigger to a React menu. Pass `bridge` to `useCommentEditor`
 * and set `editorRef.current` to the editor; render `menu`.
 */
export function useCommentSlash(commands: SlashCommand[]) {
  const editorRef = useRef<Editor | null>(null);
  const [state, setState] = useState<CommentSlashState | null>(null);
  const [index, setIndex] = useState(0);
  const filtered = useMemo(
    () => (state ? commands.filter((command) => matches(command, state.query)) : []),
    [commands, state],
  );
  const live = useRef({ filtered, index, state });
  useEffect(() => {
    live.current = { filtered, index, state };
  }, [filtered, index, state]);

  const run = useCallback((command: SlashCommand) => {
    const editor = editorRef.current;
    const current = live.current.state;
    if (!editor || !current) return;
    editor.chain().focus().deleteRange(current.range).run();
    setState(null);
    command.run(editor);
  }, []);

  const bridge = useMemo<CommentSlashBridge>(
    () => ({
      onChange: (next) => {
        setState(next);
        setIndex(0);
      },
      onKeyDown: (event) => {
        const { filtered: items, index: selected } = live.current;
        if (items.length === 0) return false;
        if (event.key === "ArrowDown") {
          setIndex((selected + 1) % items.length);
          return true;
        }
        if (event.key === "ArrowUp") {
          setIndex((selected - 1 + items.length) % items.length);
          return true;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          const command = items[selected];
          if (command) run(command);
          return true;
        }
        return false;
      },
      isOpen: () => Boolean(live.current.state) && live.current.filtered.length > 0,
    }),
    [run],
  );

  const menu =
    state && filtered.length > 0 && typeof document !== "undefined"
      ? createPortal(
          <SlashMenu commands={filtered} index={index} rect={state.rect} onHover={setIndex} onPick={run} />,
          document.body,
        )
      : null;

  return { bridge, editorRef, menu };
}

const MENU_GAP = 6;
const MENU_ROOM = 320;

function SlashMenu({
  commands,
  index,
  rect,
  onHover,
  onPick,
}: {
  commands: SlashCommand[];
  index: number;
  rect: DOMRect | null;
  onHover: (index: number) => void;
  onPick: (command: SlashCommand) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  if (!rect) return null;
  const below = rect.bottom + MENU_ROOM < window.innerHeight;
  const style: React.CSSProperties = {
    left: Math.min(rect.left - 8, window.innerWidth - 240),
    ...(below
      ? { top: rect.bottom + MENU_GAP }
      : { bottom: window.innerHeight - rect.top + MENU_GAP }),
  };
  const groups = (["Format", "Insert"] as const)
    .map((group) => ({ group, items: commands.filter((command) => command.group === group) }))
    .filter(({ items }) => items.length > 0);

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Comment commands"
      style={style}
      onMouseDown={(event) => event.preventDefault()}
      className="fixed z-50 flex max-h-[360px] w-[224px] flex-col overflow-y-auto rounded-[8px] bg-white p-1 font-[family-name:var(--font-inter),Inter,system-ui,sans-serif] shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_4px_10px_rgba(15,15,15,0.06),0_12px_32px_rgba(15,15,15,0.08)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.4)]"
    >
      {groups.map(({ group, items }, groupIndex) => (
        <div key={group} className="flex flex-col">
          {groupIndex > 0 ? <div className="-mx-1 my-1 h-px bg-[#EDEDEC] dark:bg-white/[0.08]" /> : null}
          <span className="px-1.5 pt-1 pb-1 text-xs font-medium leading-4 text-[#9B9A97] dark:text-[#7F7F7F]">{group}</span>
          {items.map((command) => {
            const position = commands.indexOf(command);
            const active = position === index;
            return (
              <button
                key={command.id}
                type="button"
                role="option"
                aria-selected={active}
                data-index={position}
                onMouseEnter={() => onHover(position)}
                onClick={() => onPick(command)}
                className={cn(
                  "flex h-7 shrink-0 cursor-pointer items-center gap-2 rounded-[5px] px-1.5 text-left",
                  active && "bg-[#F1F1EF] dark:bg-white/[0.055]",
                )}
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-[#E9E9E7] bg-white text-[#37352F] dark:border-white/[0.09] dark:bg-white/[0.03] dark:text-[#D4D4D4]">
                  {command.icon}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm leading-[18px] text-[#37352F] dark:text-[#D4D4D4]">
                  {command.label}
                </span>
                {command.shortcut ? (
                  <span className="shrink-0 text-xs leading-4 text-[#9B9A97] dark:text-[#7F7F7F]">{command.shortcut}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
