"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { RelatedPost } from "@featul/api/changelog/related";
import { cn } from "@featul/ui/lib/utils";
import { CrumbSeparatorIcon, Plus, Search, X } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/** How many requests a long list shows until it is opened. */
const SHOWN_REQUESTS = 3;
/** How many matches the search offers at once. */
const SHOWN_MATCHES = 5;
/** The most an entry can link. */
const MAX_LINKED = 20;

const row = "flex h-[30px] min-w-0 items-center gap-2 rounded-[6px]! px-2.5 text-[13.5px]";
const pressable = "cursor-pointer focus-visible:outline-2 focus-visible:outline-ring";

const byVotes = (a: RelatedPost, b: RelatedPost) => (b.upvotes ?? 0) - (a.upvotes ?? 0);

function Votes({ count, className }: { count: number | null | undefined; className?: string }) {
  if (typeof count !== "number") return null;
  return (
    <span className={cn("shrink-0 text-[12.5px] tabular-nums", notion.faint, className)}>
      {count}
      <span className="sr-only"> vote{count === 1 ? "" : "s"}</span>
    </span>
  );
}

/** The search field that takes the place of "Link a request", with matches listed under it. */
function RequestSearch({
  workspaceSlug,
  ids,
  onPick,
  onClose,
}: {
  workspaceSlug: string;
  ids: string[];
  onPick: (post: RelatedPost) => void;
  /** `refocus` when the keyboard closed it, so focus has somewhere to go back to. */
  onClose: (refocus: boolean) => void;
}) {
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const pointerDown = useRef(false);
  const close = useRef(onClose);
  close.current = onClose;
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 200);
    return () => clearTimeout(timer);
  }, [search]);

  // A press outside closes on release: closing on blur would move the page under the pointer.
  useEffect(() => {
    const onDown = () => {
      pointerDown.current = true;
    };
    const onUp = () => {
      pointerDown.current = false;
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Node) || !event.target.isConnected) return;
      if (!boxRef.current?.contains(event.target)) close.current(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const { data, isError, isPending, isPlaceholderData } = useQuery({
    queryKey: ["changelog-link-search", workspaceSlug, query],
    queryFn: async () => {
      const response = await client.changelog.relatedPostsSearch.$get({ slug: workspaceSlug, search: query });
      if (!response.ok) throw new Error("Could not search requests");
      return (await response.json()).posts;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const full = ids.length >= MAX_LINKED;
  const matches = full ? [] : (data ?? []).filter((post) => !ids.includes(post.id)).sort(byVotes).slice(0, SHOWN_MATCHES);
  const active = Math.min(index, matches.length - 1);
  const activePost = matches[active];
  // Return must not add a match for text that has since changed.
  const stale = search.trim() !== query || isPlaceholderData;

  const pick = (post: RelatedPost) => {
    onPick(post);
    setSearch("");
    setQuery("");
    setIndex(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      // Stops the panel behind from closing too.
      event.preventDefault();
      onClose(true);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (matches.length) setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activePost && !stale) pick(activePost);
    }
  };

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (pointerDown.current || !event.relatedTarget) return;
    if (!event.currentTarget.contains(event.relatedTarget)) onClose(false);
  };

  const note = full
    ? `${MAX_LINKED} requests linked. Remove one to add another.`
    : isError
      ? "Could not load requests."
      : isPending
        ? "Searching…"
        : matches.length === 0
          ? query
            ? "No matching requests."
            : "No other requests to link."
          : null;

  return (
    <div ref={boxRef} className="flex flex-col gap-1" onBlur={onBlur}>
      <label className={cn(row, "cursor-text border border-[#2383E2]")}>
        <Search className={cn("size-3.5 shrink-0", notion.icon)} />
        <input
          autoFocus
          role="combobox"
          aria-label="Search requests to link"
          aria-expanded={matches.length > 0}
          aria-controls={listId}
          aria-activedescendant={activePost ? `${listId}-${activePost.id}` : undefined}
          autoComplete="off"
          maxLength={200}
          placeholder="Type a request title…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#9B9A97] sm:text-[13.5px] dark:placeholder:text-[#7F7F7F]",
            notion.text,
          )}
        />
        <kbd className={cn("shrink-0 font-sans text-[11.5px] [@media(hover:none)]:hidden", notion.faint)}>Esc</kbd>
      </label>

      <div role="listbox" id={listId} aria-label="Matching requests" className="flex flex-col gap-1">
        {matches.map((post, position) => (
          <button
            key={post.id}
            id={`${listId}-${post.id}`}
            type="button"
            role="option"
            aria-selected={position === active}
            tabIndex={-1}
            // Focus stays in the field, ready for the next one.
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => setIndex(position)}
            onClick={() => pick(post)}
            className={cn(
              row,
              "cursor-pointer border border-dashed border-[#37352F]/[0.16] text-left dark:border-white/[0.12]",
              position === active && "bg-[#37352F]/[0.045] dark:bg-white/[0.045]",
              notion.label,
            )}
          >
            <StatusIcon status={post.roadmapStatus ?? undefined} className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{post.title}</span>
            {position === active ? (
              <span className={cn("shrink-0 text-[12.5px]", notion.faint)}>Add</span>
            ) : (
              <Votes count={post.upvotes} />
            )}
          </button>
        ))}
      </div>

      <p role="status" className={cn("px-2.5 text-[12px]", notion.faint)}>
        {note ?? "Only public requests appear on your changelog."}
      </p>
    </div>
  );
}

/** The requests an entry ships, most voted first, one full width row each. */
export function LinkedRequests({
  workspaceSlug,
  ids,
  onChange,
}: {
  workspaceSlug: string;
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const queryClient = useQueryClient();
  const refocus = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const [searching, setSearching] = useState(false);
  const queryKey = (list: string[]) => ["changelog-linked", workspaceSlug, list];
  const { data: posts = [] } = useQuery({
    queryKey: queryKey(ids),
    queryFn: async () => {
      const response = await client.changelog.relatedPostsSearch.$get({ slug: workspaceSlug, ids });
      if (!response.ok) throw new Error("Could not load linked requests");
      return (await response.json()).posts;
    },
    enabled: ids.length > 0,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const linked = posts.filter((post) => ids.includes(post.id)).sort(byVotes);
  // Folding away a single row would save no room.
  const collapsible = linked.length > SHOWN_REQUESTS + 1;
  const shown = collapsible && !expanded ? linked.slice(0, SHOWN_REQUESTS) : linked;

  const link = (post: RelatedPost) => {
    const next = [...ids, post.id];
    // The request is known already, so its row shows at once.
    queryClient.setQueryData(queryKey(next), [...linked, post]);
    // With few votes it would otherwise be folded away.
    setExpanded(true);
    onChange(next);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-1">
      {shown.map((post) => (
        <div key={post.id} className="group/linked relative">
          <Link
            href={`/workspaces/${workspaceSlug}/requests/${post.slug}`}
            className={cn(
              row,
              pressable,
              "bg-[#37352F]/[0.045] hover:bg-[#37352F]/[0.08] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] [@media(hover:none)]:pr-9",
              notion.text,
            )}
          >
            <StatusIcon status={post.roadmapStatus ?? undefined} className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{post.title}</span>
            <Votes
              count={post.upvotes}
              className="[@media(hover:hover)]:group-hover/linked:invisible group-has-[button:focus-visible]/linked:invisible"
            />
          </Link>
          {/* Takes the place of the vote count under the pointer. */}
          <ActionTooltip label="Unlink">
            <button
              type="button"
              aria-label={`Unlink ${post.title}`}
              onClick={() => onChange(ids.filter((id) => id !== post.id))}
              className={cn(
                pressable,
                "absolute top-[3px] right-1 flex size-6 items-center justify-center rounded-[5px]! opacity-0 focus-visible:opacity-100 group-hover/linked:opacity-100 [@media(hover:none)]:opacity-100",
                notion.hover,
                notion.icon,
              )}
            >
              <X className="size-3" />
            </button>
          </ActionTooltip>
        </div>
      ))}

      {searching ? (
        <RequestSearch
          workspaceSlug={workspaceSlug}
          ids={ids}
          onPick={link}
          onClose={(back) => {
            refocus.current = back;
            setSearching(false);
          }}
        />
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            ref={(element) => {
              if (!element || !refocus.current) return;
              refocus.current = false;
              element.focus();
            }}
            onClick={(event) => {
              // Else the search, already listening, takes this click as one from outside.
              event.stopPropagation();
              setSearching(true);
            }}
            className={cn(row, pressable, "flex-1", notion.faint, notion.hover)}
          >
            <Plus className="size-3.5 shrink-0" />
            <span className="truncate">Link a request</span>
          </button>
          {collapsible ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((open) => !open)}
              className={cn(row, pressable, "shrink-0 gap-1.5", notion.faint, notion.hover)}
            >
              {expanded ? "Show less" : `${linked.length - SHOWN_REQUESTS} more`}
              <CrumbSeparatorIcon className={cn("size-3", expanded ? "-rotate-90" : "rotate-90")} />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
