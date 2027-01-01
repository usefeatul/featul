"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { notion } from "@/components/requests/page/notion";
import { FeatureRing } from "../billing/usage";

const hoverBg = "hover:bg-[#37352F]/[0.04] focus-visible:bg-[#37352F]/[0.04] dark:hover:bg-white/[0.04] dark:focus-visible:bg-white/[0.04]";

/**
 * One tool in the settings window's Connections (Paper "1 + 4 · B"): its logo,
 * name and a green tick with where it stands. A connected tool opens in place
 * to say, in sentences, what it does; one that isn't shows what it would do and
 * a Connect link instead.
 */
export function ToolRow({
  icon,
  name,
  status,
  tick = true,
  mark,
  open = false,
  onToggle,
  connect,
  children,
}: {
  icon: React.ReactNode;
  name: string;
  /** Right-hand text for a connected tool, after its green tick. */
  status?: string;
  /** Show the green tick before the status; off for rows that aren't connections. */
  tick?: boolean;
  /** Replaces the green tick, e.g. a ring for something half set up. */
  mark?: React.ReactNode;
  open?: boolean;
  onToggle?: () => void;
  /** For a tool that isn't connected: what it would do, and how to connect it. */
  connect?: {
    hint: string;
    label: string;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
  };
  /** What a connected tool does, shown when it's open. */
  children?: React.ReactNode;
}) {
  const panelId = React.useId();
  const logo = (
    <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">{icon}</span>
  );

  if (connect) {
    const link = cn(
      "shrink-0 cursor-pointer text-[13px] font-medium text-[#2383E2] hover:underline disabled:cursor-default disabled:opacity-50 disabled:no-underline dark:text-[#5B9FE8]",
    );
    return (
      <div className="-mx-2 flex h-9 items-center gap-2.5 px-2 text-sm">
        {logo}
        <span className={cn("min-w-0 flex-1 truncate font-medium", notion.text)}>{name}</span>
        <span className={cn("hidden shrink-0 truncate text-[13px] sm:inline", notion.faint)}>{connect.hint}</span>
        {connect.href ? (
          <Link href={connect.href} className={link}>
            {connect.label}
          </Link>
        ) : (
          <button type="button" onClick={connect.onClick} disabled={connect.disabled} className={link}>
            {connect.label}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "-mx-2 flex flex-col rounded-lg",
        open ? "bg-[#F7F7F5] pb-1.5 dark:bg-[#202020]" : null,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={cn(
          "flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left text-sm outline-none",
          open ? null : hoverBg,
        )}
      >
        {logo}
        <span className={cn("min-w-0 flex-1 truncate font-medium", notion.text)}>{name}</span>
        {mark ?? (tick ? <FeatureRing on /> : null)}
        {status ? (
          <span className={cn("shrink-0 truncate text-[13px]", tick || mark ? notion.label : cn("hidden sm:inline", notion.faint))}>
            {status}
          </span>
        ) : null}
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cn("size-3 shrink-0 transition-transform", notion.faint, open ? "rotate-90" : null)}
        >
          <path d="M4.5 3l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div id={panelId} className="flex flex-col pr-2 pl-[2.125rem]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** One thing a tool does, written as a sentence, with an optional control on the right. */
export function ToolSentence({
  children,
  control,
  strong,
  muted,
}: {
  children: React.ReactNode;
  control?: React.ReactNode;
  /** The tool's main sentence, in full text colour. */
  strong?: boolean;
  /** Rules that are fixed, or paused while the switch is off. */
  muted?: boolean;
}) {
  return (
    <div className="flex min-h-8 items-center gap-3 py-1">
      <p
        className={cn(
          "min-w-0 flex-1 text-[13px] leading-5 wrap-break-word",
          strong ? notion.text : muted ? notion.faint : notion.label,
        )}
      >
        {children}
      </p>
      {control ? <div className="shrink-0">{control}</div> : null}
    </div>
  );
}

const pickerClass =
  "cursor-pointer font-medium underline decoration-[#37352F]/25 underline-offset-[3px] hover:decoration-[#37352F]/60 disabled:cursor-default dark:decoration-white/25 dark:hover:decoration-white/60";

/** An underlined word in a sentence, or any trigger, that opens a short menu of choices. */
export function SentencePicker<K extends string>({
  label,
  value,
  options,
  onPick,
  disabled,
  className,
  children,
}: {
  label: string;
  value: K;
  options: Array<{ key: K; label: string }>;
  onPick: (key: K) => void;
  disabled?: boolean;
  /** Replaces the underlined word's look, e.g. for a property value. */
  className?: string;
  /** Replaces the chosen option's label as the trigger. */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const current = options.find((option) => option.key === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} disabled={disabled} className={className ?? cn(pickerClass, notion.text)}>
          {children ?? current?.label ?? value}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {options.map((option) => (
            <PopoverListItem
              key={option.key}
              role="menuitemradio"
              aria-checked={option.key === value}
              onClick={() => {
                setOpen(false);
                if (option.key !== value) onPick(option.key);
              }}
            >
              {option.label}
              {option.key === value ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** An underlined word in a sentence, or any trigger, that opens a small box to type into; saves on Enter or when closed. */
export function SentenceText({
  label,
  value,
  placeholder,
  help,
  onSave,
  disabled,
  className,
  children,
}: {
  label: string;
  value: string;
  placeholder: string;
  help: string;
  onSave: (value: string) => void;
  disabled?: boolean;
  /** Replaces the underlined word's look, e.g. for a property value. */
  className?: string;
  /** Replaces the value as the trigger. */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState(value);
  const close = (save: boolean) => {
    setOpen(false);
    if (save && text.trim() !== value) onSave(text.trim());
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setText(value);
          setOpen(true);
        } else close(true);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          className={className ?? cn(pickerClass, value ? notion.text : notion.faint)}
        >
          {children ?? (value || placeholder)}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <input
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              close(true);
            } else if (event.key === "Escape") {
              event.preventDefault();
              close(false);
            }
          }}
          aria-label={label}
          placeholder={placeholder}
          className={cn(
            "h-8 w-full rounded-md border border-[#e9e9e7] bg-transparent px-2 text-[13px] outline-none focus:border-[#2383E2] dark:border-white/10",
            notion.text,
          )}
        />
        <p className={cn("px-0.5 pt-1.5 text-xs leading-4", notion.faint)}>{help}</p>
      </PopoverContent>
    </Popover>
  );
}

/** Quiet text buttons under a tool's sentences, such as Send a test and Disconnect. */
export function ToolActions({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1 pb-0.5">{children}</div>;
}

export function ToolAction({
  children,
  onClick,
  href,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}) {
  const className = cn(
    "cursor-pointer text-[13px] hover:text-[#37352F] disabled:cursor-default disabled:opacity-50 dark:hover:text-[#E6E6E6]",
    notion.label,
  );
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {children}
    </button>
  );
}
