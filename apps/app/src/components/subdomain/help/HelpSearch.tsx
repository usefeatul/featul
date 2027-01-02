"use client";

import { HelpSearchGhost } from "../ghosts";
import React from "react";
import { useRouter } from "next/navigation";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import { menuHighlightClass } from "@featul/ui/lib/overlay";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { BarTip } from "@/components/requests/page/RequestBar";
import { ArticleIcon, ClearIcon, LoaderIcon, SearchIcon, SparklesIcon } from "@/components/global/icons";
import { useDebounce } from "@/hooks/useDebounce";
import { HelpAskDialog } from "./HelpAskDialog";
import { helpArticleHref, helpIconColor, helpSearchHref } from "./content";
import { suggestedQuestions } from "./suggestedQuestions";
import { raisedPillClass } from "../portal/raised-pill";

type Result = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  collectionId: string | null;
  collectionName: string | null;
  collectionIcon: string | null;
  minutes: number;
};

type Group = { id: string; name: string; icon: string | null; results: Result[] };

type Option =
  | { key: string; kind: "ask"; question: string }
  | { key: string; kind: "article"; result: Result }
  | { key: string; kind: "all" };

/** A search counts for analytics once the visitor stops typing for this long. */
const SETTLE_MS = 1500;
/** The most the search returns, and how many of those the list shows before "See all". */
const FETCH_LIMIT = 20;
const SHOWN = 6;
/** Suggested questions come only from the closest matches, so they stay on topic. */
const CLOSEST = 4;

const tint = "bg-[#E3F0F6] dark:bg-[#1F3643]";
const blue = "text-[#2B6A8E] dark:text-[#9CCBEA]";
const ink = "text-[#1F4F6B] dark:text-[#E4F1FA]";
/** The voted upvote button's surface: a shaded fill with a lit top edge. In the Ask AI card it brightens with the whole card. */
const glossClass =
  "border border-primary/60 bg-linear-to-b from-[color-mix(in_oklab,var(--primary),black_4%)] to-[color-mix(in_oklab,var(--primary),black_16%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.18)] transition-[filter] group-hover/ask:brightness-110";
const line = "border-[#EFEFED] dark:border-white/[0.07]";
const rowClass =
  "relative isolate flex h-[34px] w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-left text-sm";

/** Matches under their collection, in the order each collection's best match came. */
function groupByCollection(results: Result[]): Group[] {
  const groups = new Map<string, Group>();
  for (const result of results) {
    const id = result.collectionId ?? "";
    const group = groups.get(id) ?? { id, name: result.collectionName ?? "More articles", icon: result.collectionIcon, results: [] };
    group.results.push(result);
    groups.set(id, group);
  }
  return [...groups.values()];
}

/**
 * Help article search (Paper "Portal · Help search dropdown", 1 + 2 with Ask A + B): the field
 * opens into one panel holding a blue Ask AI card with a couple of questions to ask, the matching
 * articles under their collections, and a footer with the keys and the results page.
 * Enter opens the best article; with `askAi`, Cmd/Ctrl+Enter asks.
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
  // The row moved to; until then the best article is the one Enter opens.
  const [picked, setPicked] = React.useState<string | null>(null);
  const [asking, setAsking] = React.useState("");
  const [mod, setMod] = React.useState("⌘");
  const debounced = useDebounce(query.trim(), 200);
  const settled = useDebounce(query.trim(), SETTLE_MS);
  const tracked = React.useRef("");

  React.useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) setMod("Ctrl ");
  }, []);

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
      .$get({ slug, q: debounced, limit: FETCH_LIMIT })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setResults(((data as { articles?: Result[] })?.articles ?? []) as Result[]);
        setPicked(null);
      })
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, slug]);

  const large = size === "lg";
  const trimmed = query.trim();
  const canAsk = askAi && trimmed.length >= 3;
  const groups = React.useMemo(() => groupByCollection(results.slice(0, SHOWN)), [results]);
  const questions = React.useMemo(
    () => (canAsk && large ? suggestedQuestions(results.slice(0, CLOSEST).map((r) => r.title), trimmed) : []),
    [canAsk, large, results, trimmed],
  );

  // Top to bottom as they're drawn, for the arrow keys.
  const options: Option[] = [
    ...(canAsk ? [{ key: "ask", kind: "ask" as const, question: trimmed }] : []),
    ...questions.map((question) => ({ key: `ask:${question}`, kind: "ask" as const, question })),
    ...groups.flatMap((g) => g.results.map((result) => ({ key: result.id, kind: "article" as const, result }))),
    ...(results.length > 0 ? [{ key: "all", kind: "all" as const }] : []),
  ];
  const active =
    options.find((o) => o.key === picked) ?? options.find((o) => o.key === results[0]?.id) ?? options[0];
  const optionId = (key: string) => `${listId}-${options.findIndex((o) => o.key === key)}`;

  const choose = (option: Option | undefined) => {
    if (!option) return;
    setOpen(false);
    // Ask AI records the question itself (as an "ai" search), so only article picks count here.
    if (option.kind === "ask") return setAsking(option.question);
    track(trimmed);
    if (option.kind === "all") return router.push(helpSearchHref(trimmed));
    router.push(helpArticleHref(option.result.slug));
  };

  const move = (step: 1 | -1) => {
    const next = options[options.findIndex((o) => o.key === active?.key) + step];
    if (!next) return;
    setPicked(next.key);
    // The row is already drawn; only its highlight changes.
    document.getElementById(optionId(next.key))?.scrollIntoView({ block: "nearest" });
  };

  const showPanel = open && trimmed.length > 0;
  const searching = results.length === 0 && (loading || debounced !== trimmed);

  const optionProps = (key: string) => ({
    type: "button" as const,
    role: "option",
    id: optionId(key),
    tabIndex: -1,
    "aria-selected": active?.key === key,
    onMouseMove: () => setPicked(key),
    onClick: () => choose(options.find((o) => o.key === key)),
  });
  const well = (key: string) => (active?.key === key ? <span aria-hidden className={menuHighlightClass} /> : null);

  return (
    // Holds the closed field's height, so opening the panel never moves the page.
    <div className={cn("relative w-full", large ? "h-11" : "h-8", showPanel && "z-30", notion.font, className)}>
      <div
        className={cn(
          "absolute inset-x-0 top-0 overflow-hidden",
          showPanel
            ? cn(
                "bg-popover shadow-[0_0_0_1px_rgba(15,15,15,0.07),0_3px_6px_rgba(15,15,15,0.06),0_12px_32px_rgba(15,15,15,0.16)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_12px_32px_rgba(0,0,0,0.5)]",
                large ? "rounded-[14px]" : "rounded-[10px]",
              )
            : large
              ? // The feedback page's raised pill, with a ring while typing.
                cn(
                  raisedPillClass,
                  "focus-within:shadow-[0_0_0_1px_rgba(35,131,226,0.45),0_0_0_4px_rgba(35,131,226,0.12)] dark:focus-within:shadow-[0_0_0_1px_rgba(35,131,226,0.55),0_0_0_4px_rgba(35,131,226,0.16)]",
                )
              : "rounded-[6px] bg-[#37352F]/[0.04] focus-within:bg-[#37352F]/[0.06] dark:bg-white/[0.05] dark:focus-within:bg-white/[0.07]",
        )}
      >
        {/* Large: the page's ask box. Small: the rail's quick find, like Notion's sidebar search. */}
        <div className={cn("flex items-center gap-2.5", large ? "h-11 pr-1.5 pl-4" : "h-8 px-2")}>
          {large && askAi && !showPanel ? (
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
            aria-activedescendant={showPanel && active ? optionId(active.key) : undefined}
            aria-label="Search articles"
            value={query}
            placeholder={large && askAi ? "Ask a question or search articles" : "Search articles"}
            onChange={(e) => {
              setQuery(e.target.value);
              setPicked(null);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                move(1);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                move(-1);
              } else if (e.key === "Enter") {
                e.preventDefault();
                choose(canAsk && (e.metaKey || e.ctrlKey) ? options[0] : active);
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
          {loading ? <LoaderIcon className={cn("size-4 shrink-0", large && "mr-2.5", notion.icon)} /> : null}
          {showPanel && !loading ? (
            <BarTip label="Clear">
              <button
                type="button"
                aria-label="Clear search"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  large ? "size-8" : "-mr-1 size-6",
                  notion.icon,
                  notion.hover,
                )}
              >
                <ClearIcon className={large ? "size-4" : "size-3.5"} />
              </button>
            </BarTip>
          ) : null}
          {large && askAi && !loading && !showPanel ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => (canAsk ? choose(options[0]) : inputRef.current?.focus())}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring",
                glossClass,
              )}
            >
              Ask AI
            </button>
          ) : null}
        </div>

        {showPanel ? (
          // Keeps focus in the field, so the panel stays open while it's clicked or scrolled.
          <div id={listId} role="listbox" aria-label="Search results" onMouseDown={(e) => e.preventDefault()} className={cn("border-t", line)}>
            <div className="max-h-[min(36rem,65dvh)] overflow-y-auto overscroll-contain p-1.5">
              {canAsk ? (
                <div className={cn("flex flex-col", large ? "p-1" : "pb-1")}>
                  {large ? (
                    <span
                      aria-hidden
                      className={cn("inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]", tint, blue)}
                    >
                      <SparklesIcon className="size-3.5 shrink-0" />
                      Ask AI
                    </span>
                  ) : null}
                  <button
                    {...optionProps("ask")}
                    aria-label={`Ask AI: ${trimmed}`}
                    className={cn(
                      "group/ask flex w-full cursor-pointer text-left transition-shadow",
                      tint,
                      large
                        ? "items-center gap-4 rounded-b-[10px] rounded-tr-[10px] px-4 py-3.5 max-sm:flex-col max-sm:items-start max-sm:gap-3"
                        : "items-center gap-2 rounded-[8px] px-2.5 py-2",
                      active?.key === "ask" && "shadow-[inset_0_0_0_1.5px_rgba(91,151,189,0.7)]",
                    )}
                  >
                    {large ? (
                      <>
                        <span className="min-w-0 flex-1 max-sm:w-full">
                          <span className={cn("block truncate text-base font-semibold leading-[22px]", ink)}>“{trimmed}”</span>
                          <span className={cn("mt-0.5 block text-[13px] leading-5", blue)}>
                            Get a short answer from the help articles, with sources.
                          </span>
                        </span>
                        <span className={cn("inline-flex h-[34px] shrink-0 items-center rounded-[9px] px-3.5 text-[13px] font-semibold", glossClass)}>
                          Get an answer
                        </span>
                      </>
                    ) : (
                      <>
                        <SparklesIcon className={cn("size-3.5 shrink-0", blue)} />
                        <span className={cn("min-w-0 flex-1 truncate text-[13px] font-semibold leading-[18px]", ink)}>Ask AI “{trimmed}”</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}

              {questions.map((question) => (
                <button key={question} {...optionProps(`ask:${question}`)} className={cn(rowClass, blue)}>
                  {well(`ask:${question}`)}
                  <SparklesIcon aria-hidden className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{question}</span>
                </button>
              ))}

              {results.length === 0 ? (
                searching ? (
                  <div className={cn("px-3 py-6 text-center text-sm", notion.label)}>Searching…</div>
                ) : (
                  <HelpSearchGhost query={trimmed} />
                )
              ) : (
                groups.map((group) => (
                  <div key={group.id} role="group" aria-label={group.name} className="pt-2">
                    <div aria-hidden className={cn("flex h-6 items-center gap-2.5 px-2.5 text-xs font-medium", notion.label)}>
                      <span className="flex w-4 shrink-0 justify-center">
                        {group.id ? (
                          <HelpCollectionIcon icon={group.icon} className={cn("size-3.5", notionIcon[helpIconColor(group.icon)])} />
                        ) : (
                          <ArticleIcon className={cn("size-3.5", notion.icon)} />
                        )}
                      </span>
                      <span className="truncate">{group.name}</span>
                    </div>
                    {group.results.map((result) => (
                      <button key={result.id} {...optionProps(result.id)} className={cn(rowClass, notion.text)}>
                        {well(result.id)}
                        <ArticleIcon aria-hidden className={cn("size-4 shrink-0", notion.icon)} />
                        <span className="min-w-0 flex-1 truncate font-medium">{result.title}</span>
                        {large ? <span className={cn("shrink-0 text-xs tabular-nums", notion.label)}>{result.minutes} min</span> : null}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>

            {results.length > 0 ? (
              <div className={cn("flex h-10 items-center gap-4 border-t pr-1.5", large ? "pl-4" : "pl-1.5", line)}>
                {large ? (
                  <div aria-hidden className={cn("flex items-center gap-4 text-xs max-sm:hidden", notion.label)}>
                    <Hint keys="↑↓" label="Select" />
                    <Hint keys="↵" label={active?.kind === "ask" ? "Ask AI" : "Open"} />
                    {canAsk ? <Hint keys={`${mod}↵`} label="Ask AI" /> : null}
                  </div>
                ) : null}
                <button
                  {...optionProps("all")}
                  className={cn(
                    "relative isolate inline-flex h-7 cursor-pointer items-center rounded-[6px] px-2.5 text-xs font-medium",
                    large ? "sm:ml-auto max-sm:-ml-2.5" : "",
                    notion.text,
                  )}
                >
                  {well("all")}
                  {results.length < FETCH_LIMIT ? `See all ${results.length} ${results.length === 1 ? "result" : "results"}` : "See all results"}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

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

function Hint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("font-semibold", notion.text)}>{keys}</span>
      {label}
    </span>
  );
}
