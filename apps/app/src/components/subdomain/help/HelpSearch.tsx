"use client";

import { HelpSearchGhost } from "../ghosts";
import React from "react";
import { useRouter } from "next/navigation";
import { client } from "@featul/api/client";
import { notion } from "@/components/requests/page/notion";
import { cn } from "@featul/ui/lib/utils";
import { ArticleIcon, LoaderIcon, SearchIcon, SparklesIcon } from "@/components/global/icons";
import { useDebounce } from "@/hooks/useDebounce";
import { HelpAskDialog } from "./HelpAskDialog";
import { helpArticleHref, helpSearchHref } from "./content";
import { raisedPillActionClass, raisedPillClass } from "../portal/raised-pill";

type Result = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  collectionName: string | null;
};

type Option = { kind: "article"; result: Result } | { kind: "ask" } | { kind: "all" };

/** A search counts for analytics once the visitor stops typing for this long. */
const SETTLE_MS = 1500;

/**
 * Help article search: debounced as you type, arrow keys to move, Enter to open.
 * With `askAi`, the first option hands the query to Ask AI; the last opens the results page.
 */
export function HelpSearch({
  slug,
  size = "lg",
  className,
  askAi = false,
  initialQuery = "",
}: {
  slug: string;
  size?: "lg" | "sm";
  className?: string;
  askAi?: boolean;
  /** The results page opens with its query already in the box. */
  initialQuery?: string;
}) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();
  const [query, setQuery] = React.useState(initialQuery);
  const [results, setResults] = React.useState<Result[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [asking, setAsking] = React.useState("");
  const debounced = useDebounce(query.trim(), 200);
  const settled = useDebounce(query.trim(), SETTLE_MS);
  const tracked = React.useRef("");

  const track = React.useCallback(
    (q: string) => {
      if (q.length < 2 || q.toLowerCase() === tracked.current) return;
      tracked.current = q.toLowerCase();
      void client.help.trackSearch.$post({ slug, q: q.slice(0, 120) }).catch(() => {});
    },
    [slug],
  );

  React.useEffect(() => {
    track(settled);
  }, [settled, track]);

  React.useEffect(() => {
    if (!debounced) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    client.help.search
      .$get({ slug, q: debounced })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const articles = ((data as { articles?: Result[] })?.articles ?? []) as Result[];
        setResults(articles);
        // Ask AI sits on top, but Enter still opens the best article when there is one.
        setActive(askAi && debounced.length >= 3 && articles.length > 0 ? 1 : 0);
      })
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [askAi, debounced, slug]);

  const trimmed = query.trim();
  const canAsk = askAi && trimmed.length >= 3;
  const offset = canAsk ? 1 : 0;
  const options: Option[] = [
    ...(canAsk ? [{ kind: "ask" as const }] : []),
    ...results.map((result) => ({ kind: "article" as const, result })),
    ...(results.length > 0 ? [{ kind: "all" as const }] : []),
  ];
  const allIndex = options.length - 1;

  const choose = (option: Option | undefined) => {
    if (!option) return;
    setOpen(false);
    // Ask AI records the question itself (as an "ai" search), so only article picks count here.
    if (option.kind === "ask") return setAsking(trimmed);
    track(trimmed);
    if (option.kind === "all") return router.push(helpSearchHref(trimmed));
    router.push(helpArticleHref(option.result.slug));
  };

  const showPanel = open && trimmed.length > 0;
  const large = size === "lg";

  return (
    <div className={cn("relative w-full", className)}>
      {/* Large: the page's ask box. Small: the rail's quick find, like Notion's sidebar search. */}
      <div
        className={cn(
          "flex items-center gap-2.5 transition-[box-shadow,background-color]",
          notion.font,
          large
            ? // The feedback page's raised pill, with a ring while typing.
              cn(
                raisedPillClass,
                "pr-1.5 pl-4 focus-within:shadow-[0_0_0_1px_rgba(35,131,226,0.45),0_0_0_4px_rgba(35,131,226,0.12)] dark:focus-within:shadow-[0_0_0_1px_rgba(35,131,226,0.55),0_0_0_4px_rgba(35,131,226,0.16)]",
              )
            : "h-8 rounded-[6px] bg-[#37352F]/[0.04] px-2 focus-within:bg-[#37352F]/[0.06] dark:bg-white/[0.05] dark:focus-within:bg-white/[0.07]",
        )}
      >
        {large && askAi ? (
          <SparklesIcon className={cn("size-4 shrink-0", notion.icon)} />
        ) : (
          <SearchIcon className={cn("shrink-0", large ? "size-4" : "size-[15px]", notion.icon)} />
        )}
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search articles"
          value={query}
          placeholder={large ? (askAi ? "Ask a question or search articles" : "Search articles") : "Search articles"}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, options.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(options[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          className={cn(
            "min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden",
            notion.text,
            "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
            // 16px on phones so iOS Safari doesn't zoom the page when the field is focused.
            large ? "text-base sm:text-[15px]" : "text-base sm:text-sm",
          )}
        />
        {loading ? <LoaderIcon className={cn("size-4 shrink-0", notion.icon)} /> : null}
        {large && askAi && !loading ? (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => (trimmed.length >= 3 ? choose({ kind: "ask" }) : inputRef.current?.focus())}
            className={cn(
              "inline-flex h-8 cursor-pointer px-3.5 text-[13px] font-medium transition-opacity hover:opacity-90",
              raisedPillActionClass,
            )}
          >
            Ask AI
          </button>
        ) : null}
      </div>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className={cn(
            // As wide as the field: the sidebar's own edge would cut off anything wider.
            "absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-[10px] bg-popover p-1 shadow-[0_0_0_1px_rgba(15,15,15,0.05),0_3px_6px_rgba(15,15,15,0.1),0_9px_24px_rgba(15,15,15,0.2)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_9px_24px_rgba(0,0,0,0.5)]",
          )}
        >
          {canAsk ? (
            <button
              type="button"
              role="option"
              aria-selected={active === 0}
              onMouseEnter={() => setActive(0)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose({ kind: "ask" })}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-[6px] px-2.5 py-2 text-left",
                active === 0 && "bg-[#37352F]/[0.06] dark:bg-white/[0.06]",
              )}
            >
              <SparklesIcon className={cn("size-4 shrink-0", notion.icon)} />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                Ask AI: <span className="font-medium">{trimmed}</span>
              </span>
              <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">Answer from articles</span>
            </button>
          ) : null}
          {results.length === 0 ? (
            loading || debounced !== trimmed ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">Searching…</div>
            ) : (
              // Keeps focus in the field, so the list stays open while Ask AI is clicked.
              <div onMouseDown={(e) => e.preventDefault()}>
                <HelpSearchGhost query={trimmed} onAsk={canAsk ? () => choose({ kind: "ask" }) : undefined} />
              </div>
            )
          ) : (
            results.map((result, index) => (
              <button
                key={result.id}
                type="button"
                role="option"
                aria-selected={index + offset === active}
                onMouseEnter={() => setActive(index + offset)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose({ kind: "article", result })}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-3 rounded-[6px] px-2.5 py-2 text-left",
                  index + offset === active && "bg-[#37352F]/[0.06] dark:bg-white/[0.06]",
                )}
              >
                <ArticleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{result.title}</span>
                  {result.summary ? (
                    <span className="block truncate text-xs text-muted-foreground">{result.summary}</span>
                  ) : null}
                </span>
                {result.collectionName ? (
                  <span className="hidden shrink-0 pt-0.5 text-[11px] text-muted-foreground sm:inline">{result.collectionName}</span>
                ) : null}
              </button>
            ))
          )}
          {results.length > 0 ? (
            <button
              type="button"
              role="option"
              aria-selected={active === allIndex}
              onMouseEnter={() => setActive(allIndex)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose({ kind: "all" })}
              className={cn(
                "mt-1 flex w-full cursor-pointer items-center gap-3 rounded-[6px] border-t border-[#37352F]/[0.06] px-2.5 py-2 text-left dark:border-white/[0.06]",
                active === allIndex && "bg-[#37352F]/[0.06] dark:bg-white/[0.06]",
              )}
            >
              <SearchIcon className={cn("size-4 shrink-0", notion.icon)} />
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                See all results for <span className="font-medium text-foreground">{trimmed}</span>
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {askAi ? (
        <HelpAskDialog
          slug={slug}
          open={Boolean(asking)}
          onOpenChange={(next) => !next && setAsking("")}
          initialQuestion={asking}
        />
      ) : null}
    </div>
  );
}
