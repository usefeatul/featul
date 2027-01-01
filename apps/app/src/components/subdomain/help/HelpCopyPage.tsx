"use client";

import React from "react";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CheckIcon, Copy } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { BarTip } from "@/components/requests/page/RequestBar";
import { toast } from "sonner";

/** Markdown: a filled tile with "M↓" cut out of it. */
function MarkdownIcon({ className }: { className?: string }) {
  const id = React.useId();
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <mask id={id}>
        <rect width="24" height="24" fill="#fff" />
        <path d="M5.5 15.5v-7l3 3.5 3-3.5v7M16.5 8.5v7M14 13l2.5 2.5L19 13" fill="none" stroke="#000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </mask>
      <rect x="1.5" y="4.5" width="21" height="15" rx="3.5" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}

/** Claude: a burst of rounded rays. */
function ClaudeIcon({ className }: { className?: string }) {
  const rays = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      {rays.map((angle, i) => (
        <line
          key={i}
          x1={12 + Math.cos(angle) * 2}
          y1={12 + Math.sin(angle) * 2}
          x2={12 + Math.cos(angle) * (i % 2 ? 8.5 : 10)}
          y2={12 + Math.sin(angle) * (i % 2 ? 8.5 : 10)}
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** ChatGPT: the OpenAI knot. */
function OpenAiIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.53-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.98v5.68a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.87Zm16.6 3.86-5.84-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.68a.79.79 0 0 0-.4-.67Zm2.01-3.03-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.79.79 0 0 0-.39.68Zm1.1-2.37 2.6-1.5 2.61 1.5v3l-2.6 1.5-2.61-1.5Z"
      />
    </svg>
  );
}

/** Cursor: a solid cube with one face shaded. */
function CursorIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 1.8 21 7v10l-9 5.2L3 17V7Z" fill="currentColor" />
      <path d="M12 12 21 7v10l-9 5.2Z" fill="#fff" fillOpacity={0.35} />
    </svg>
  );
}

function Item({
  icon,
  title,
  hint,
  ...props
}: { icon: React.ReactNode; title: string; hint: string } & (
  | { as: "a"; href: string; target?: string; rel?: string; onClick?: () => void }
  | { as?: "button"; onClick: () => void; disabled?: boolean }
)) {
  return (
    <PopoverListItem
      {...(props as React.ComponentProps<typeof PopoverListItem>)}
      aria-disabled={"disabled" in props && props.disabled ? true : undefined}
      className="items-start gap-2.5 py-1.5 pr-3 pl-2 disabled:cursor-default disabled:opacity-50"
    >
      <span aria-hidden className={cn("mt-px flex size-4 shrink-0 items-center justify-center [&_svg]:size-4", notion.icon)}>
        {icon}
      </span>
      <span className="flex min-w-0 flex-col gap-px">
        <span className={cn("text-[13px] leading-4 font-medium", notion.text)}>{title}</span>
        <span className={cn("text-xs leading-4", notion.faint)}>{hint}</span>
      </span>
    </PopoverListItem>
  );
}

/**
 * "Copy page": copies a help article as Markdown, and its menu views that Markdown or hands the
 * page to an AI chat (Claude, ChatGPT, Cursor) to ask questions about it. The chats need an
 * address they can read, so without `aiUrl` (a draft) they wait until it is published.
 */
export function CopyPageButton({
  getMarkdown,
  prefetch,
  viewHref,
  aiUrl,
  variant = "pill",
  className,
}: {
  getMarkdown: () => Promise<string>;
  /** Warms the text up when they reach for the button. */
  prefetch?: () => void;
  /** Where "View as Markdown" goes; without it, the text opens as a file of its own. */
  viewHref?: string;
  /** The Markdown's public address, for the AI chats. */
  aiUrl?: string;
  /** A bordered pill beside a title, or plain buttons in a page's bar. */
  variant?: "pill" | "bar";
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    setOpen(false);
    try {
      // Safari only lets a click write to the clipboard synchronously, so hand it the pending text.
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": getMarkdown().then((text) => new Blob([text], { type: "text/plain" })) }),
        ]);
      } else {
        await navigator.clipboard.writeText(await getMarkdown());
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the page");
    }
  };

  const viewAsFile = () => {
    setOpen(false);
    // Opened within the click so it isn't blocked, then pointed at the text once it's ready.
    const tab = window.open("", "_blank");
    void getMarkdown().then((text) => {
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      if (tab) tab.location.href = url;
      else window.open(url, "_blank");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    });
  };

  const prompt = aiUrl ? `Read ${aiUrl} so I can ask questions about it.` : "";
  const chats = [
    { title: "Open in Claude", icon: <ClaudeIcon />, href: `https://claude.ai/new?q=${encodeURIComponent(prompt)}` },
    { title: "Open in ChatGPT", icon: <OpenAiIcon />, href: `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}` },
    { title: "Open in Cursor", icon: <CursorIcon />, href: `https://cursor.com/link/prompt?text=${encodeURIComponent(prompt)}` },
  ];

  const bar = variant === "bar";
  const half = cn(
    "inline-flex cursor-pointer items-center transition-colors focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#37352F]/[0.06] dark:data-[state=open]:bg-white/[0.055]",
    bar ? "h-7 rounded-[6px]" : "h-8",
    notion.text,
    notion.hover,
  );

  return (
    <div
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className={cn(
        "inline-flex shrink-0 items-center",
        bar ? "ml-1 gap-1 text-sm" : cn("overflow-hidden rounded-full border bg-background text-[13px] font-medium", notion.divider),
        notion.font,
        className,
      )}
    >
      <BarTip label={copied ? "Copied" : "Copy as Markdown"}>
        <button type="button" onClick={copy} className={cn(half, "gap-1.5 [&_svg]:size-3.5", bar ? "px-2" : "pr-2.5 pl-3")}>
          {copied ? <CheckIcon className={notion.icon} /> : <Copy className={notion.icon} />}
          {/* A bar on a phone has room for the icon alone; the tooltip names it. */}
          <span aria-live="polite" className={cn(bar && "max-sm:sr-only")}>
            {copied ? "Copied" : "Copy page"}
          </span>
        </button>
      </BarTip>
      {/* Top to bottom, splitting the pill in two. */}
      {bar ? null : <span aria-hidden className="w-px self-stretch bg-[#E9E9E7] dark:bg-white/[0.09]" />}
      <Popover open={open} onOpenChange={setOpen}>
        <BarTip label="More ways to use this page">
          <PopoverTrigger asChild>
            <button type="button" aria-label="More ways to use this page" className={cn(half, "justify-center", bar ? "w-7" : "w-8")}>
              <svg aria-hidden viewBox="0 0 10 10" className="size-2.5">
                <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeOpacity={0.7} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </PopoverTrigger>
        </BarTip>
        <PopoverContent align="end" list className="w-fit min-w-0">
          {/* Five two-line items: taller than the usual list cap, so let it show them all. */}
          <PopoverList className="max-h-none sm:max-h-none">
            <Item icon={<Copy />} title="Copy as Markdown" hint="Copy this page to paste into an AI chat" onClick={copy} />
            {viewHref ? (
              <Item
                as="a"
                href={viewHref}
                target="_blank"
                rel="noopener"
                onClick={() => setOpen(false)}
                icon={<MarkdownIcon />}
                title="View as Markdown"
                hint="Open this page as plain text"
              />
            ) : (
              <Item icon={<MarkdownIcon />} title="View as Markdown" hint="Open this page as plain text" onClick={viewAsFile} />
            )}
            <PopoverSeparator />
            {chats.map((chat) =>
              aiUrl ? (
                <Item
                  key={chat.title}
                  as="a"
                  href={chat.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  icon={chat.icon}
                  title={chat.title}
                  hint="Ask questions about this page"
                />
              ) : (
                <Item key={chat.title} disabled icon={chat.icon} title={chat.title} hint="Publish it first, so the chat can read it" onClick={() => {}} />
              ),
            )}
          </PopoverList>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** The portal's article page: the Markdown comes from the article's .md address. */
export function HelpCopyPage({ markdownHref, className }: { markdownHref: string; className?: string }) {
  const cache = React.useRef<Promise<string> | null>(null);
  const [absolute, setAbsolute] = React.useState<string>();

  React.useEffect(() => {
    setAbsolute(new URL(markdownHref, window.location.origin).toString());
  }, [markdownHref]);

  // Fetched once, as soon as they reach for the button, so the copy itself is instant.
  const load = React.useCallback(() => {
    cache.current ??= fetch(markdownHref).then((res) => {
      if (!res.ok) throw new Error("Could not load the page");
      return res.text();
    });
    cache.current.catch(() => (cache.current = null));
    return cache.current;
  }, [markdownHref]);

  return (
    <CopyPageButton
      getMarkdown={load}
      prefetch={() => void load()}
      viewHref={markdownHref}
      aiUrl={absolute ?? markdownHref}
      className={className}
    />
  );
}
