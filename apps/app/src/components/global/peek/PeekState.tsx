"use client";

import type { ReactNode, RefObject } from "react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import type { PeekStateReason } from "@/lib/peek-load-error";

export { PeekLoadError, peekReason, type PeekStateReason } from "@/lib/peek-load-error";

/* What a side peek shows when its page can't be shown: centred in the panel, with the tilted
   pages of the empty states. The front page says what it is, the corner badge says why. */

export type PeekStateKind = "article" | "request" | "update";

function Glyph({ kind, className }: { kind: PeekStateKind; className: string }) {
  if (kind === "article") {
    return (
      <path
        d="M45 27c5-2 10-1.5 14 1.5v22c-4-2.5-9-3-14-1.2zM75 27c-5-2-10-1.5-14 1.5v22c4-2.5 9-3 14-1.2z"
        className={cn("fill-current", className)}
      />
    );
  }
  if (kind === "request") {
    return (
      <path
        d="M60 23.5c.8 0 1.5.3 2 .9l9.6 11c1 1.2.2 3-1.4 3H65v10.6a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2V38.4h-5.2c-1.6 0-2.4-1.8-1.4-3l9.6-11c.5-.6 1.2-.9 2-.9z"
        className={cn("fill-current", className)}
      />
    );
  }
  return (
    <g className={className}>
      <path
        d="M47.5 31.5h5.5l14.2-7.6c1.1-.6 2.3.2 2.3 1.4v24.4c0 1.2-1.2 2-2.3 1.4L53 43.5h-5.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"
        className="fill-current"
      />
      <path d="M51.5 45.5h5l1.8 6.5a1.4 1.4 0 0 1-1.4 1.8h-2.4a1.6 1.6 0 0 1-1.5-1.2z" className="fill-current" />
      <path d="M73 32.5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

const FRONT = { x: 37, y: 8, width: 46, height: 60, rx: 7 };

/** Tilted pages with the kind on the front one and the reason in a badge cut out of its corner. */
export function PeekStateIcon({ kind, reason }: { kind: PeekStateKind; reason: PeekStateReason }) {
  const id = useId();
  const badgeOnly = `${id}-badge`;
  const behind = `${id}-behind`;
  const gone = reason === "gone";
  return (
    <svg viewBox="0 0 120 80" aria-hidden className="h-20 w-[120px] shrink-0">
      <mask id={badgeOnly}>
        <rect width="120" height="80" fill="#fff" />
        <circle cx="84" cy="60" r="12.5" fill="#000" />
      </mask>
      {/* The missing page is see-through, so the ones behind stop at its edge. */}
      <mask id={behind}>
        <rect width="120" height="80" fill="#fff" />
        <rect {...FRONT} fill="#000" />
        <circle cx="84" cy="60" r="12.5" fill="#000" />
      </mask>
      <g mask={`url(#${gone ? behind : badgeOnly})`}>
        <rect x="22" y="14" width="44" height="56" rx="7" transform="rotate(-9 44 42)" className="fill-[#F1F1EF] dark:fill-[#262626]" />
        <rect x="54" y="14" width="44" height="56" rx="7" transform="rotate(9 76 42)" className="fill-[#EBEBE9] dark:fill-[#2C2C2C]" />
      </g>
      <g mask={`url(#${badgeOnly})`}>
        {gone ? (
          <rect
            x="37.75"
            y="8.75"
            width="44.5"
            height="58.5"
            rx="6.5"
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="4 3.5"
            className="stroke-[#C7C6C4] dark:stroke-[#5E5E5E]"
          />
        ) : (
          <rect {...FRONT} className="fill-[#E3E2E0] dark:fill-[#363636]" />
        )}
        <Glyph
          kind={kind}
          className={gone ? "text-[#C7C6C4] dark:text-[#5E5E5E]" : "text-[#B4B3B0] dark:text-[#737373]"}
        />
      </g>
      <circle
        cx="84"
        cy="60"
        r="10"
        className={gone ? "fill-[#9B9A97] dark:fill-[#7F7F7F]" : "fill-[#2383E2] dark:fill-[#4A9BEA]"}
      />
      {reason === "error" ? (
        <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M88.3 58.1A4.7 4.7 0 1 0 88.5 61.6" />
          <path d="M88.9 54.6v3.9h-3.9" />
        </g>
      ) : reason === "denied" ? (
        <g>
          <path d="M81.6 58.6v-1.8a2.4 2.4 0 0 1 4.8 0v1.8" fill="none" stroke="#fff" strokeWidth="1.7" />
          <rect x="79.6" y="58.4" width="8.8" height="6.6" rx="1.6" fill="#fff" />
        </g>
      ) : (
        <rect x="79.5" y="59" width="9" height="2.2" rx="1.1" fill="#fff" />
      )}
    </svg>
  );
}

const NOUN: Record<PeekStateKind, { name: string; gone: string; denied: string }> = {
  article: {
    name: "article",
    gone: "It was deleted, or moved out of this help center.",
    denied: "Only people who can edit the help center open articles here. Ask a workspace admin for access.",
  },
  request: {
    name: "request",
    gone: "It was deleted, or merged into another request.",
    denied: "Ask a workspace admin for access to this board.",
  },
  update: {
    name: "update",
    gone: "It was deleted or unpublished.",
    denied: "Drafts are only for people who can edit the changelog. Ask a workspace admin for access.",
  },
};

const button = cn(
  "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[7px] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60",
  "bg-[#37352F]/[0.06] hover:bg-[#37352F]/[0.1] dark:bg-white/[0.08] dark:hover:bg-white/[0.12]",
  notion.text,
);
const quiet = cn(
  "inline-flex h-[30px] cursor-pointer items-center rounded-[7px] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.label,
  notion.hover,
);

function RetryGlyph({ spinning }: { spinning: boolean }) {
  return (
    <svg viewBox="0 0 14 14" aria-hidden className={cn("size-3.5", spinning && "animate-spin")}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11.2 5.6A4.4 4.4 0 1 0 11.4 8.4" />
        <path d="M11.8 2.6v3.2H8.6" />
      </g>
    </svg>
  );
}

/**
 * The vertical shift that puts the state level with the page's own empty state beside the
 * panel, when there is one in view, so the two read as one line. Without one it stays at 0
 * and the state sits in the middle of the panel.
 */
function useLevelWithPage(ref: RefObject<HTMLDivElement | null>) {
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const panel = el.closest("[data-peek-door]");
    const measure = () => {
      const empty = [...document.querySelectorAll<HTMLElement>("[data-page-empty]")].find(
        (node) => !panel?.contains(node),
      );
      const page = empty?.getBoundingClientRect();
      const edge = panel?.getBoundingClientRect().left ?? 0;
      // Only beside the panel: where it covers the page (phones) there is nothing to line up with.
      if (!page || page.height === 0 || page.right > edge + 1) return setShift(0);
      const box = el.getBoundingClientRect();
      // Where the block sits before it is moved, read off the element so repeat measures don't add up.
      const moved = el.style.transform ? new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 : 0;
      setShift(Math.round(page.top + page.height / 2 - (box.top - moved + box.height / 2)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el.parentElement ?? el);
    const empty = document.querySelector("[data-page-empty]");
    if (empty) observer.observe(empty);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref]);
  return shift;
}

/**
 * The whole state, centred in what's left of the panel under its bar. Give onRetry for errors
 * and onClose for pages that are gone; `name` overrides the noun ("idea" on the portal).
 * onOpenMerged, for a page merged into another, says so and offers the way there.
 */
export function PeekState({
  kind,
  reason,
  name,
  goneText,
  onRetry,
  retrying = false,
  onClose,
  onOpenMerged,
}: {
  kind: PeekStateKind;
  reason: PeekStateReason;
  name?: string;
  goneText?: string;
  onRetry?: () => void;
  retrying?: boolean;
  onClose?: () => void;
  onOpenMerged?: () => void;
}) {
  const block = useRef<HTMLDivElement>(null);
  const shift = useLevelWithPage(block);
  const noun = NOUN[kind];
  const thing = name ?? noun.name;
  const merged = reason === "gone" && Boolean(onOpenMerged);
  const title =
    reason === "error"
      ? `This ${thing} couldn't load`
      : merged
        ? `This ${thing} was merged`
        : reason === "gone"
          ? `This ${thing} isn't here any more`
          : `You can't open this ${thing}`;
  const body =
    reason === "error"
      ? "We couldn't reach it just now. Check your connection, then try again."
      : merged
        ? `It was folded into another ${thing}, along with its votes.`
        : reason === "gone"
          ? (goneText ?? noun.gone)
          : noun.denied;
  let actions: ReactNode = null;
  if (reason === "error" && onRetry) {
    actions = (
      <button type="button" onClick={onRetry} disabled={retrying} aria-busy={retrying} className={button}>
        <RetryGlyph spinning={retrying} />
        Try again
      </button>
    );
  } else {
    actions = (
      <>
        {merged ? (
          <button type="button" onClick={onOpenMerged} className={button}>
            Open the merged {thing}
          </button>
        ) : null}
        {onClose ? (
          <button type="button" onClick={onClose} className={quiet}>
            Close
          </button>
        ) : null}
      </>
    );
  }

  return (
    <div
      role={reason === "error" ? "alert" : "status"}
      className={cn("flex min-h-0 flex-1 flex-col items-center justify-center px-6 pb-12 text-center", notion.font)}
    >
      <div
        ref={block}
        className="flex flex-col items-center"
        style={shift ? { transform: `translateY(${shift}px)` } : undefined}
      >
        <PeekStateIcon kind={kind} reason={reason} />
        <p className={cn("m-0 pt-4 text-base font-semibold", notion.text)}>{title}</p>
        <p className={cn("m-0 max-w-[320px] pt-1.5 text-sm text-balance", notion.label)}>{body}</p>
        {merged || onClose || (reason === "error" && onRetry) ? (
          <div className="flex items-center justify-center gap-2 pt-4">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
