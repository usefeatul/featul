"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import TextareaAutosize from "react-textarea-autosize";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { ArrowUp, CaretDownIcon } from "@/components/global/icons";
import type { AssistantAction } from "./actions";
import { Marked } from "./marked";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/* The box and the copy drawn over it must wrap at exactly the same places. */
const textClass =
  "px-1 py-0.5 text-[15px] leading-6 whitespace-pre-wrap break-words";

const toolClass =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px]! border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

const toolActiveClass =
  "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary";

export function PromptBox({
  inputRef,
  value,
  names,
  selectionText,
  placeholder,
  menuOpen,
  busy,
  actions,
  onAction,
  onChange,
  onClick,
  onKeyUp,
  onKeyDown,
  onFocus,
  onAttach,
  onSend,
  onStop,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  /** Request names to colour where the message writes them. */
  names: string[];
  selectionText?: string;
  placeholder: string;
  menuOpen: boolean;
  /** What is being worked on; unset when nothing is. */
  busy?: string;
  actions: AssistantAction[];
  onAction: (action: AssistantAction) => void;
  onChange: (value: string, caret: number) => void;
  onClick: (event: MouseEvent<HTMLTextAreaElement>) => void;
  onKeyUp: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onFocus: () => void;
  onAttach: () => void;
  onSend: () => void;
  onStop: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const marked = names.length > 0 && value.includes("@");

  useLayoutEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = inputRef.current?.scrollTop ?? 0;
    }
  }, [value, marked, inputRef]);

  return (
    <div className="relative rounded-[20px]! border border-border bg-card p-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-colors focus-within:border-foreground/20 dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
      {busy ? <Working /> : null}

      {selectionText && !busy ? (
        <p
          className="mb-2 ml-1 line-clamp-2 border-l-2 border-primary pl-2.5 text-[13px] italic leading-[18px] text-muted-foreground"
          title={selectionText}
        >
          <span className="sr-only">Selected text: </span>
          {selectionText}
        </p>
      ) : null}

      <div className="relative">
        <TextareaAutosize
          ref={inputRef}
          value={value}
          onChange={(event) =>
            onChange(
              event.target.value,
              event.target.selectionStart ?? event.target.value.length,
            )
          }
          onClick={onClick}
          onKeyUp={onKeyUp}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          onScroll={(event) => {
            if (overlayRef.current) {
              overlayRef.current.scrollTop = event.currentTarget.scrollTop;
            }
          }}
          minRows={2}
          maxRows={7}
          aria-label="Message the assistant"
          placeholder={busy ?? placeholder}
          className={cn(
            textClass,
            "scrollbar-hide block w-full resize-none bg-transparent placeholder:text-muted-foreground/60 focus:outline-none",
            busy && "placeholder:text-muted-foreground",
            marked ? "text-transparent caret-foreground" : "text-foreground",
          )}
        />
        {marked ? (
          <div
            ref={overlayRef}
            aria-hidden="true"
            className={cn(
              textClass,
              "pointer-events-none absolute inset-0 overflow-hidden text-foreground",
            )}
          >
            <Marked text={value} names={names} />
            {/* Keeps a trailing new line as tall here as it is in the box. */}
            {"\u200b"}
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <ActionTooltip label="Add requests" side="top">
          <button
            type="button"
            className={cn(toolClass, menuOpen && toolActiveClass)}
            onClick={onAttach}
            disabled={Boolean(busy)}
            aria-label="Add requests"
            aria-expanded={menuOpen}
            aria-controls="changelog-feedback-picker"
          >
            <span className="text-sm font-semibold leading-none">@</span>
          </button>
        </ActionTooltip>
        <span className="flex-1" />
        {busy ? (
          <>
            <span className="px-2 text-xs text-muted-foreground/60">esc</span>
            <SendButton
              label="Stop"
              className="bg-foreground text-background hover:bg-foreground/90"
              onClick={onStop}
            >
              <span className="size-2.5 rounded-[2.5px] bg-current" />
            </SendButton>
          </>
        ) : (
          <>
            <ActionsMenu actions={actions} onAction={onAction} />
            <SendButton
              label="Send"
              disabled={!value.trim()}
              className="bg-[#2383E2] text-white hover:bg-[#0077D4] disabled:bg-muted disabled:text-muted-foreground/60"
              onClick={onSend}
            >
              <ArrowUp className="size-4" strokeWidth={2.25} />
            </SendButton>
          </>
        )}
      </div>
    </div>
  );
}

function SendButton({
  label,
  disabled,
  className,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  className: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <ActionTooltip label={label} side="top">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px]! transition-colors disabled:cursor-default",
          className,
        )}
      >
        {children}
      </button>
    </ActionTooltip>
  );
}

/* Leaves only a thin ring of whatever is painted inside, shaped like the box. */
const ringStyle: CSSProperties = {
  padding: 1.5,
  WebkitMask:
    "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  maskComposite: "exclude",
};

/**
 * A light travelling over the top border while the assistant works. It is painted
 * on the border itself, so it bends round the corners and fades down the sides.
 */
function Working() {
  const still = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -inset-px [mask-image:linear-gradient(to_bottom,#000_8px,transparent_36px)]"
    >
      <span
        className="absolute inset-0 overflow-hidden rounded-[20px]!"
        style={ringStyle}
      >
        <motion.span
          className={cn(
            "absolute inset-y-0 left-0 bg-linear-to-r from-transparent via-primary to-transparent",
            still ? "w-full opacity-70" : "w-3/5",
          )}
          animate={still ? undefined : { x: ["-100%", "170%"] }}
          transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity }}
        />
      </span>
    </span>
  );
}

function ActionsMenu({
  actions,
  onAction,
}: {
  actions: AssistantAction[];
  onAction: (action: AssistantAction) => void;
}) {
  const [open, setOpen] = useState(false);
  const picked = useRef(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-8 cursor-pointer items-center gap-1 rounded-[10px]! px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground"
        >
          Actions
          <CaretDownIcon className="size-3 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        list
        side="top"
        align="end"
        className="w-fit min-w-0"
        // The picked action moves to the message box; do not pull focus back.
        onCloseAutoFocus={(event) => {
          if (picked.current) event.preventDefault();
          picked.current = false;
        }}
      >
        <PopoverList>
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <PopoverListItem
                key={action.label}
                type="button"
                onClick={() => {
                  picked.current = true;
                  setOpen(false);
                  onAction(action);
                }}
                className="w-full gap-2"
              >
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                {action.label}
              </PopoverListItem>
            );
          })}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
