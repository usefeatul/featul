"use client";

import React from "react";
import Link from "next/link";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CheckIcon, SearchIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion, rowButtonClass } from "@/components/requests/page/notion";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { PeekTip } from "@/components/requests/page/PeekTip";
import { canPeek, useRequestPeek } from "@/hooks/useRequestPeek";
import { dayToDate } from "@/lib/roadmap-dates";
import type { RoadmapTimelineData, TimelineBar, TimelineStatus } from "@/lib/roadmap-timeline";
import type { RequestItemData } from "@/types/request";
import { boardDotClass } from "../DomainSidebar";
import { usePortalData } from "../PortalDataProvider";
import { LoadMore } from "@/components/global/LoadMore";
import { PortalRequestPeek } from "../portal/RequestPeek";
import { RoadmapFilterSheet } from "./RoadmapFilterSheet";
import { RoadmapMobileList } from "./RoadmapMobileList";
import { PortalFlagChips } from "../portal/flags";
import { GhostMessage, ghostBar, ghostTitle } from "@/components/global/GhostEmpty";
import { RoadmapMobileGhost, useShareIdea, type GhostMessageProps } from "../ghosts";

const MONTH = 160;
const ROW = 36;
const HEAD = 36;
/** Short ideas still get a bar you can see and hit. */
const MIN_BAR = 48;
/** Ideas added each time the end of the list scrolls into view. */
const PAGE = 25;
/** The idea column: narrower on a phone so some of the timeline still shows. */
const LIST = "w-[180px] sm:w-[300px]";

/** The timeline sits in a light grey well, no border (Paper "Border 5"); the row in hand turns white. */
const WELL = "bg-[#F9F9F8] dark:bg-[#202020]";
const WELL_LINE = "border-[#EDEDEB] dark:border-white/[0.07]";
const ROW_ON = "bg-white dark:bg-[#262626]";

/** The empty timeline: fourteen rows, as tall as a filled one, fading out as they go down. */
const GHOST_ROWS = [0.95, 0.9, 0.84, 0.78, 0.71, 0.64, 0.57, 0.5, 0.43, 0.36, 0.29, 0.22, 0.15, 0.09];
/** Its faded rows' title widths, and bars set around today. */
const GHOST_TITLES = ["w-[58%]", "w-[44%]", "w-[52%]", "w-[38%]", "w-[48%]", "w-[40%]"];
const GHOST_BARS = [
  [-150, 180],
  [-60, 240],
  [40, 170],
  [-110, 210],
  [90, 150],
  [-20, 260],
] as const;

const MONTH_NAME = new Intl.DateTimeFormat("en-US", { month: "short" });

const BAR: Record<TimelineStatus, string> = {
  completed: "bg-[#DBEDDB] dark:bg-[#243D30]",
  progress:
    "bg-[#FBF3DB] shadow-[inset_0_0_0_1px_rgba(195,145,22,0.2)] dark:bg-[#3F3322] dark:shadow-[inset_0_0_0_1px_rgba(195,145,22,0.25)]",
  planned:
    "bg-[#F6F3F9] shadow-[inset_0_0_0_1px_rgba(154,109,215,0.33)] dark:bg-[#2B2431] dark:shadow-[inset_0_0_0_1px_rgba(154,109,215,0.35)]",
};

/** The status pill when it's the one chosen: the same tint as its bars. */
const PILL_ON: Record<TimelineStatus, string> = {
  completed: "bg-[#DBEDDB] text-[#1C3829] dark:bg-[#243D30] dark:text-[#C9E3D3]",
  progress:
    "bg-[#FBF3DB] text-[#5C4317] shadow-[inset_0_0_0_1px_rgba(195,145,22,0.2)] dark:bg-[#3F3322] dark:text-[#F1E1B4]",
  planned:
    "bg-[#F6F3F9] text-[#412454] shadow-[inset_0_0_0_1px_rgba(154,109,215,0.33)] dark:bg-[#2B2431] dark:text-[#E2D3F0]",
};

type Filter = "all" | TimelineStatus;
type Sort = "votes" | "start" | "newest";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "progress", label: "In progress" },
  { value: "planned", label: "Planned" },
  { value: "completed", label: "Shipped" },
];

const SORTS: Array<{ value: Sort; label: string }> = [
  { value: "votes", label: "Most voted" },
  { value: "start", label: "Start date" },
  { value: "newest", label: "Newest" },
];

/** An idea on the roadmap; planned ideas with no dates yet have no bar. */
type Entry = { item: RequestItemData; status: TimelineStatus; bar: TimelineBar | null };

/** Pixels from the left edge of the first month to the start of `day`. */
function makeX(from: string) {
  const start = dayToDate(from);
  return (day: string) => {
    const date = dayToDate(day);
    const months = (date.getFullYear() - start.getFullYear()) * 12 + (date.getMonth() - start.getMonth());
    const inMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return (months + (date.getDate() - 1) / inMonth) * MONTH;
  };
}

/** A plain click, not one that asks for a new tab or window. */
function isPlainClick(event: React.MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

const pageHref = (slug: string) => `/board/p/${encodeURIComponent(slug)}?from=roadmap`;

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className="size-2.5">
      <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** "Sort Most voted" and "Board All boards": a label, the choice, and a menu of the others. */
function MenuPicker<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; dot?: string }>;
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const current = options.find((option) => option.value === value) ?? options[0];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current?.label}`}
          className={cn(
            "flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-[13px] leading-4 transition-colors",
            "focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-[#37352F]/[0.06] dark:data-[state=open]:bg-white/[0.055]",
            notion.hover,
          )}
        >
          {/* The choice says enough on its own when room is short, such as beside the peek. */}
          <span className={cn("hidden @3xl:inline", notion.label)}>{label}</span>
          <span className={cn("font-medium", notion.text)}>{current?.label}</span>
          <span className={notion.label}>
            <Chevron />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" list className="w-fit min-w-0">
        <PopoverList>
          {options.map((option) => (
            <PopoverListItem
              key={option.value}
              role="menuitemradio"
              aria-checked={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.dot ? <span aria-hidden className={cn("size-3 shrink-0 rounded-[4px]", option.dot)} /> : null}
              <span className="flex-1 text-sm">{option.label}</span>
              {option.value === value ? <CheckIcon className="size-3.5 opacity-70" /> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The public roadmap as a timeline that stays one screen tall however busy it gets
 * (Paper "Busy 3" with the "Busy 4" filters): ideas listed by name and votes on the left,
 * each beside its bar, in a panel that scrolls on its own. Search, status, board and sort
 * narrow it down; a click opens the idea in the side peek.
 */
export function RoadmapTimeline({ data }: { data: RoadmapTimelineData }) {
  const { from, months, today, rows, unscheduled } = data;
  const portal = usePortalData();
  const x = React.useMemo(() => makeX(from), [from]);
  const scroller = React.useRef<HTMLDivElement>(null);
  const listHead = React.useRef<HTMLDivElement>(null);
  const { peekSlug, openPeek, closePeek } = useRequestPeek();

  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [board, setBoard] = React.useState("all");
  const [sort, setSort] = React.useState<Sort>("votes");
  const [limit, setLimit] = React.useState(PAGE);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const entries = React.useMemo<Entry[]>(
    () => [
      ...rows.map(({ item, bar }) => ({ item, status: bar.status, bar })),
      ...unscheduled.map((item) => ({ item, status: "planned" as const, bar: null })),
    ],
    [rows, unscheduled],
  );

  // Boards in the order the portal lists them, so each keeps its colour.
  const boards = React.useMemo(() => {
    const used = new Set(entries.map(({ item }) => item.boardSlug));
    return portal.boards
      .map((b, index) => ({ value: b.slug, label: b.name, dot: boardDotClass(index) }))
      .filter((b) => used.has(b.value));
  }, [entries, portal.boards]);

  // Search and board first, so each status pill counts what it would show.
  const matching = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter(
      ({ item }) =>
        (board === "all" || item.boardSlug === board) && (!needle || item.title.toLowerCase().includes(needle)),
    );
  }, [entries, query, board]);

  const counts = React.useMemo(() => {
    const out: Record<Filter, number> = { all: matching.length, progress: 0, planned: 0, completed: 0 };
    for (const { status } of matching) out[status] += 1;
    return out;
  }, [matching]);

  // What each board would show with the search and status as they are.
  const boardCounts = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const out: Record<string, number> = {};
    for (const { item, status } of entries) {
      if (filter !== "all" && status !== filter) continue;
      if (needle && !item.title.toLowerCase().includes(needle)) continue;
      out[item.boardSlug] = (out[item.boardSlug] ?? 0) + 1;
    }
    return out;
  }, [entries, query, filter]);

  const sorted = React.useMemo(() => {
    const list = filter === "all" ? [...matching] : matching.filter((entry) => entry.status === filter);
    return list.sort((a, b) => {
      // Pinned ideas come first whatever the sort, as on the feedback board.
      const pinned = Number(Boolean(b.item.isPinned)) - Number(Boolean(a.item.isPinned));
      if (pinned) return pinned;
      if (sort === "newest") return b.item.createdAt.localeCompare(a.item.createdAt);
      if (sort === "start") {
        if (!a.bar || !b.bar) return a.bar ? -1 : b.bar ? 1 : b.item.upvotes - a.item.upvotes;
        return a.bar.start.localeCompare(b.bar.start) || b.item.upvotes - a.item.upvotes;
      }
      return b.item.upvotes - a.item.upvotes;
    });
  }, [matching, filter, sort]);

  // Each change of search, status, board or sort starts from the first page again.
  const narrow = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setLimit(PAGE);
  };

  const peekIndex = peekSlug ? sorted.findIndex(({ item }) => item.slug === peekSlug) : -1;
  // The one open in the peek always shows, even past the page.
  const shown = sorted.slice(0, Math.max(limit, peekIndex + 1));
  const hasMore = shown.length < sorted.length;
  // A new callback after each step, so the marker checks again whether the end is still in view.
  const showMore = React.useCallback(() => setLimit((current) => Math.max(current, shown.length) + PAGE), [shown.length]);

  // Votes cast in the peek show in the list.
  const [votes, setVotes] = React.useState<Record<string, { upvotes: number; hasVoted: boolean }>>({});
  const withVotes = React.useCallback(
    (item: RequestItemData) => (votes[item.id] ? { ...item, ...votes[item.id] } : item),
    [votes],
  );
  const handleVote = React.useCallback((id: string, upvotes: number, hasVoted: boolean) => {
    setVotes((current) => ({ ...current, [id]: { upvotes, hasVoted } }));
  }, []);

  const todayX = x(today);
  const width = months * MONTH;

  // Open on today, a third of the way across the timeline, so the recent past shows beside what's next.
  React.useLayoutEffect(() => {
    const el = scroller.current;
    const list = listHead.current?.offsetWidth ?? 300;
    if (el) el.scrollLeft = Math.max(0, todayX - (el.clientWidth - list) / 3);
  }, [todayX]);

  // Keep the idea open in the peek in sight: its row in the panel and its bar beside it.
  React.useEffect(() => {
    if (!peekSlug) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const el = scroller.current;
        const row = el?.querySelector<HTMLElement>(`[data-row="${CSS.escape(peekSlug)}"]`);
        if (!el || !row) return;
        let top = el.scrollTop;
        if (row.offsetTop < top + HEAD) top = row.offsetTop - HEAD;
        else if (row.offsetTop + ROW > top + el.clientHeight) top = row.offsetTop + ROW - el.clientHeight;
        let left = el.scrollLeft;
        const bar = row.querySelector<HTMLElement>("[data-bar]");
        const view = el.clientWidth - (listHead.current?.offsetWidth ?? 300);
        if (bar) {
          const end = bar.offsetLeft + Math.min(bar.offsetWidth, view - 32);
          if (bar.offsetLeft < left + 16 || end > left + view - 16) left = Math.max(0, bar.offsetLeft - 24);
        }
        if (top !== el.scrollTop || left !== el.scrollLeft) el.scrollTo({ top, left, behavior: "smooth" });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [peekSlug]);

  const open = (event: React.MouseEvent, slug: string) => {
    if (!isPlainClick(event) || !canPeek()) return;
    event.preventDefault();
    openPeek(slug);
  };

  const activeFilters = (filter !== "all" ? 1 : 0) + (board !== "all" ? 1 : 0);
  const { share, modal: shareModal } = useShareIdea();
  const emptyMessage: GhostMessageProps =
    entries.length === 0
      ? {
          kind: "roadmap",
          title: "Nothing on the roadmap yet",
          line: "Ideas the team plans show up here with rough dates.",
          action: { label: "Share an idea", onClick: () => share() },
        }
      : {
          kind: "search",
          badge: false,
          title: "No ideas match",
          line: "Nothing on the roadmap fits this search or filter.",
          action: {
            label: "Clear filters",
            onClick: () => {
              setQuery("");
              setFilter("all");
              setBoard("all");
              setLimit(PAGE);
            },
          },
        };
  const searchPlaceholder = `Search ${entries.length} ${entries.length === 1 ? "idea" : "ideas"}`;

  const fromDate = dayToDate(from);
  const todayMonth = today.slice(0, 7);
  const monthLabels = Array.from({ length: months }, (_, i) => {
    const month = new Date(fromDate.getFullYear(), fromDate.getMonth() + i, 1);
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
    const label = month.getMonth() === 0 || i === 0 ? `${MONTH_NAME.format(month)} ${month.getFullYear()}` : MONTH_NAME.format(month);
    // Steps aside for the Today marker rather than sitting under it.
    const start = i * MONTH;
    const covered = start + 10 < todayX + 26 && start + 10 + label.length * 6.6 > todayX - 26;
    return { key, label, current: key === todayMonth, left: covered ? Math.max(start, todayX + 16) : start };
  });
  // Month lines drawn once, as a background, under every row.
  const grid: React.CSSProperties = {
    width,
    backgroundImage: "linear-gradient(to right, var(--roadmap-grid) 1px, transparent 1px)",
    backgroundSize: `${MONTH}px 100%`,
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", notion.font)}>
      {/* On a phone: search, and one Filter button that opens a bottom sheet. */}
      <div className="flex items-center gap-2 md:hidden">
        <label
          className={cn(
            "flex h-[34px] min-w-0 flex-1 items-center gap-2 rounded-lg bg-[#F1F1EF] px-3 dark:bg-white/[0.055]",
            "focus-within:shadow-[inset_0_0_0_1px_#2383E2]",
          )}
        >
          <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} />
          <input
            type="search"
            value={query}
            onChange={(event) => narrow(setQuery)(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search the roadmap"
            className={cn(
              "h-full min-w-0 flex-1 bg-transparent text-[15px] leading-5 outline-none [&::-webkit-search-cancel-button]:hidden",
              "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
              notion.text,
            )}
          />
        </label>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className={cn(
            "flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#F1F1EF] px-3 text-[15px] leading-5 font-medium dark:bg-white/[0.055]",
            "focus-visible:outline-2 focus-visible:outline-ring",
            notion.text,
          )}
        >
          <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3.5", notion.icon)}>
            <path d="M2 4h12M4.5 8h7M7 12h2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Filter
          {activeFilters > 0 ? (
            <span className="flex size-[18px] items-center justify-center rounded-full bg-[#2383E2] text-[11px] font-semibold leading-none text-white">
              {activeFilters}
              <span className="sr-only"> on</span>
            </span>
          ) : null}
        </button>
      </div>

      <div className="md:hidden">
        <RoadmapMobileList
          entries={shown.map((entry) => ({ ...entry, item: withVotes(entry.item) }))}
          today={today}
          sortLabel={SORTS.find((s) => s.value === sort)?.label ?? ""}
          hrefFor={pageHref}
          onOpen={open}
          empty={<RoadmapMobileGhost {...emptyMessage} />}
        />
        <LoadMore hasMore={hasMore} onLoad={showMore} />
      </div>

      <RoadmapFilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        filters={FILTERS}
        filter={filter}
        onFilter={narrow(setFilter)}
        counts={counts}
        boards={boards}
        board={board}
        onBoard={narrow(setBoard)}
        boardCounts={boardCounts}
        sorts={SORTS}
        sort={sort}
        onSort={narrow(setSort)}
        canReset={filter !== "all" || board !== "all" || sort !== "votes"}
        onReset={() => {
          setFilter("all");
          setBoard("all");
          setSort("votes");
          setLimit(PAGE);
        }}
      />

      {/* Sized by the space it has, which the side peek takes half of. */}
      <div className="@container hidden md:block">
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={cn(
            "flex h-[30px] w-full items-center gap-2 rounded-md bg-[#F1F1EF] px-2.5 @3xl:w-56 @5xl:w-64 dark:bg-white/[0.055]",
            "focus-within:shadow-[inset_0_0_0_1px_#2383E2]",
          )}
        >
          <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} />
          <input
            type="search"
            value={query}
            onChange={(event) => narrow(setQuery)(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search the roadmap"
            className={cn(
              "h-full min-w-0 flex-1 bg-transparent text-[13px] leading-4 outline-none [&::-webkit-search-cancel-button]:hidden",
              "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
              notion.text,
            )}
          />
        </label>
        <div role="radiogroup" aria-label="Status" className="flex items-center gap-1 overflow-x-auto @3xl:ml-1">
          {FILTERS.map(({ value, label }) => {
            const on = filter === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => narrow(setFilter)(value)}
                className={cn(
                  "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] leading-4 font-medium transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-ring",
                  on
                    ? value === "all"
                      ? cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text)
                      : PILL_ON[value]
                    : cn(notion.label, notion.hover),
                )}
              >
                {label}
                <span className={cn("text-xs font-normal tabular-nums", on ? "opacity-60" : notion.faint)}>
                  {counts[value]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-1">
        {boards.length > 1 ? (
          <MenuPicker
            label="Board"
            value={board}
            options={[{ value: "all", label: "All boards" }, ...boards]}
            onChange={narrow(setBoard)}
          />
        ) : null}
        <MenuPicker label="Sort" value={sort} options={SORTS} onChange={narrow(setSort)} />
        </div>
      </div>
      </div>

      <div
        ref={scroller}
        role="region"
        aria-label="Roadmap timeline"
        className={cn(
          "@container relative hidden max-h-[min(560px,calc(100dvh-240px))] min-h-[220px] overflow-auto overscroll-contain rounded-xl [scrollbar-width:thin] md:block",
          "[--roadmap-grid:#EFEFED] dark:[--roadmap-grid:rgba(255,255,255,0.045)]",
          WELL,
        )}
      >
        <div className="relative w-max min-w-full">
          {/* Month lines and today, behind the rows. */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex">
            <div className={cn(LIST, "shrink-0")} />
            <div className="relative h-full" style={grid}>
              <div className="absolute bottom-0 w-0.5 bg-[#E16F64]/70" style={{ left: todayX, top: HEAD }} />
            </div>
          </div>

          <div className={cn("sticky top-0 z-20 flex border-b", WELL, WELL_LINE)} style={{ height: HEAD }}>
            <div
              ref={listHead}
              className={cn(
                LIST,
                "sticky left-0 z-10 flex shrink-0 items-center justify-between border-r px-3.5 text-xs leading-4",
                WELL,
                WELL_LINE,
                notion.label,
              )}
            >
              <span>Idea</span>
              <span>Votes</span>
            </div>
            <div className="relative h-full shrink-0" style={{ width }}>
              {monthLabels.map(({ key, label, current, left }) => (
                <span
                  key={key}
                  aria-hidden
                  className={cn(
                    "absolute top-0 flex h-full items-center truncate px-2.5 text-xs leading-4",
                    current ? cn("font-medium", notion.text) : notion.faint,
                  )}
                  style={{ left, width: MONTH }}
                >
                  {label}
                </span>
              ))}
              <span
                aria-hidden
                className="absolute top-2 flex h-5 items-center rounded-[4px] bg-[#E16F64] px-1.5 text-[11px] font-semibold leading-[14px] text-white"
                style={{ left: todayX - 22 }}
              >
                Today
              </span>
            </div>
          </div>

          <ol className="m-0 list-none p-0">
            {shown.map(({ item: base, status, bar }) => {
              const item = withVotes(base);
              const peeked = item.slug === peekSlug;
              const left = bar ? Math.min(x(bar.start), width - MIN_BAR) : 0;
              const barWidth = bar ? Math.min(Math.max(x(bar.end) + MONTH / 30 - left, MIN_BAR), width - left) : 0;
              return (
                <li
                  key={item.id}
                  data-row={item.slug}
                  className={cn(
                    "group relative flex",
                    peeked ? ROW_ON : "hover:bg-white dark:hover:bg-[#262626]",
                  )}
                  style={{ height: ROW }}
                >
                  <Link
                    href={pageHref(item.slug)}
                    onClick={(event) => open(event, item.slug)}
                    className={cn(
                      LIST,
                      "sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r px-3.5 text-[13px] leading-[18px]",
                      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      peeked ? ROW_ON : cn(WELL, "group-hover:bg-white dark:group-hover:bg-[#262626]"),
                      WELL_LINE,
                    )}
                  >
                    <StatusIcon status={status} className="size-3.5 shrink-0" />
                    <span className={cn("min-w-0 truncate font-medium", notion.text)}>{item.title}</span>
                    {/* Same chips as the feedback list, as icons in this narrow column; a pinned one says why it sits above ideas with more votes. */}
                    <PortalFlagChips flags={item} icons />
                    <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-1">
                      {/* The row is the link, so this only says what a click does, as on the ideas list. */}
                      <PeekTip>
                        <span aria-hidden className={cn(rowButtonClass, "ml-0 max-lg:hidden! group-hover:flex", notion.label)}>
                          <SidePeekIcon className="size-[11px]" />
                          Open
                        </span>
                      </PeekTip>
                      <span className={cn("text-xs tabular-nums", notion.label)}>
                        {item.upvotes}
                        <span className="sr-only"> votes</span>
                      </span>
                    </span>
                  </Link>
                  <div className="relative shrink-0" style={{ width }}>
                    {bar ? (
                      <Link
                        href={pageHref(item.slug)}
                        data-bar
                        tabIndex={-1}
                        aria-hidden
                        title={item.title}
                        onClick={(event) => open(event, item.slug)}
                        style={{ left, width: barWidth }}
                        className={cn(
                          "absolute top-[7px] h-[22px] rounded-[5px]! transition-[filter] hover:brightness-[0.97] dark:hover:brightness-110",
                          BAR[bar.status],
                          bar.openEnd && "[mask-image:linear-gradient(to_right,black_calc(100%-48px),transparent)]",
                          // Inside the bar: the fade on an open bar would hide an outline.
                          peeked && "shadow-[inset_0_0_0_2px_#2383E2] dark:shadow-[inset_0_0_0_2px_#2383E2]",
                        )}
                      />
                    ) : (
                      <span
                        className={cn("absolute top-0 flex h-full items-center text-xs leading-4", notion.faint)}
                        style={{ left: todayX + 10 }}
                      >
                        No date yet
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {shown.length === 0 ? (
            <>
              <ol aria-hidden className="m-0 list-none p-0">
                {GHOST_ROWS.map((opacity, i) => (
                  <li key={i} className="flex" style={{ height: ROW }}>
                    {/* Only what's in the row fades; the idea column stays solid over the month lines. */}
                    <div className={cn(LIST, "sticky left-0 z-10 flex shrink-0 items-center border-r", WELL, WELL_LINE)}>
                      <span className="flex min-w-0 flex-1 items-center gap-2 px-3.5" style={{ opacity }}>
                        <span className="size-3.5 shrink-0 rounded-full border-[1.5px] border-[#37352F]/[0.16] dark:border-white/[0.16]" />
                        <span className={cn("h-2", ghostTitle, GHOST_TITLES[i % GHOST_TITLES.length])} />
                        <span className={cn("ml-auto h-1.5 w-5 shrink-0", ghostBar)} />
                      </span>
                    </div>
                    <div className="relative shrink-0" style={{ width }}>
                      <span
                        className="absolute top-[7px] h-[22px] rounded-[5px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]"
                        style={{
                          left: Math.max(8, todayX + (GHOST_BARS[i % GHOST_BARS.length]?.[0] ?? 0)),
                          width: GHOST_BARS[i % GHOST_BARS.length]?.[1] ?? 160,
                          opacity,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
              {/* Over the rows, held to the part of the timeline in view. */}
              <div
                className="sticky left-0 z-[15] flex w-[100cqw] items-center justify-center"
                style={{ height: GHOST_ROWS.length * ROW, marginTop: -GHOST_ROWS.length * ROW }}
              >
                <GhostMessage {...emptyMessage} />
              </div>
            </>
          ) : null}
          <LoadMore hasMore={hasMore} onLoad={showMore} className="min-h-6 py-0" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={cn("m-0 text-[13px] leading-4", notion.faint)}>
          {sorted.length > 0 ? `Showing ${shown.length} of ${sorted.length}. ` : ""}Dates are estimates and can move.
        </p>
      </div>

      <PortalRequestPeek
        slug={peekSlug}
        item={peekIndex >= 0 ? withVotes(sorted[peekIndex]!.item) : undefined}
        prevSlug={peekIndex > 0 ? sorted[peekIndex - 1]?.item.slug : undefined}
        nextSlug={peekIndex >= 0 ? sorted[peekIndex + 1]?.item.slug : undefined}
        position={peekIndex >= 0 ? `${peekIndex + 1} of ${sorted.length} on the roadmap` : undefined}
        pageHref={peekSlug ? pageHref(peekSlug) : undefined}
        onOpen={openPeek}
        onClose={closePeek}
        onVoteChange={handleVote}
      />
      {shareModal}
    </div>
  );
}
