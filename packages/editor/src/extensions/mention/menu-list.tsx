import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { menuRowActiveClass, menuRowClass } from "../../components/ui/menu";
import type { MentionSuggestionItem } from "../../types";

export type EditorMentionMenuProps = {
  items: MentionSuggestionItem[];
  command: (item: MentionSuggestionItem) => void;
  isLoading?: boolean;
  /** Where the typed "@" is. */
  clientRect?: (() => DOMRect | null) | null;
};

const getInitials = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((token) => token[0]?.toUpperCase() ?? "")
    .join("") || "@";

/**
 * Mention suggestion menu shown when typing '@' in the editor.
 */
export const EditorMentionMenu = ({
  items,
  command,
  isLoading,
  clientRect,
}: EditorMentionMenuProps) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectItem = (index: number) => {
    const item = items.at(index);
    if (item) {
      command(item);
    }
  };

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useEffect(() => {
    const selectedItem = itemRefs.current[selectedIndex];
    if (selectedItem && listRef.current) {
      selectedItem.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedIndex]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isLoading || items.length === 0 || event.isComposing) return;
      if (event.key === "ArrowDown") setSelectedIndex((prev) => (prev + 1) % items.length);
      else if (event.key === "ArrowUp") setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
      else if (event.key === "Enter") selectItem(selectedIndex);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };

    // Before the editor, which would keep these keys to itself.
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [items, selectedIndex, isLoading]);

  const rect = useRef(clientRect);
  rect.current = clientRect;
  const anchor = useRef({ getBoundingClientRect: () => rect.current?.() ?? new DOMRect() });

  if (isLoading) {
    return null;
  }

  return (
    <Popover open={true}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        id="mention-command"
        list
        side="bottom"
        align="start"
        sideOffset={6}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        {items.length === 0 ? (
          <div className="px-3 py-2 text-[13px] text-muted-foreground">
            No people found
          </div>
        ) : (
          <div
            ref={listRef}
            aria-label="People"
            className="flex max-h-64 flex-col gap-0.5 overflow-y-auto p-1"
            role="listbox"
          >
            {items.map((item, index) => (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                aria-selected={selectedIndex === index}
                className={cn(menuRowClass, "gap-2", selectedIndex === index && menuRowActiveClass)}
                onClick={() => selectItem(index)}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setSelectedIndex(index)}
                data-selected={selectedIndex === index}
                role="option"
                tabIndex={-1}
                type="button"
              >
                <Avatar className="size-5 rounded-md">
                  <AvatarImage src={item.avatarUrl ?? undefined} />
                  <AvatarFallback className="rounded-md text-[9px]">
                    {getInitials(item.label)}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-60 truncate">{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

/**
 * Handles mention menu keyboard routing from suggestion lifecycle hooks.
 */
export const handleMentionNavigation = (event: KeyboardEvent) => {
  if (["ArrowUp", "ArrowDown", "Enter"].includes(event.key)) {
    const mentionCommand = document.querySelector<HTMLElement>("#mention-command");

    if (mentionCommand) {
      if (event.key === "Enter") {
        const selectedItem = mentionCommand.querySelector<HTMLElement>(
          '[data-selected="true"]',
        );

        if (selectedItem) {
          event.preventDefault();
          event.stopPropagation();
          selectedItem.click();
          return true;
        }

        const firstItem = mentionCommand.querySelector<HTMLElement>(
          "button",
        );

        if (firstItem) {
          event.preventDefault();
          event.stopPropagation();
          firstItem.click();
          return true;
        }
      }

      event.preventDefault();
      event.stopPropagation();
      return true;
    }
  }

  return false;
};
