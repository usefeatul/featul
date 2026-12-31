"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";
import { canPeek, useRequestPeek } from "@/hooks/useRequestPeek";
import { dayToDate } from "@/lib/roadmap-dates";
import type { RoadmapTimelineData, TimelineBar, TimelineStatus } from "@/lib/roadmap-timeline";
import type { RequestItemData } from "@/types/request";
import { IdeaRow } from "../portal/IdeaRow";
import { PortalRequestPeek } from "../portal/RequestPeek";

const MONTH = 184;
const ROW = 32;
const ROW_GAP = 10;
const HEAD = 34;
/** Short ideas still get room for their title. */
const MIN_BAR = 200;

const MONTH_NAME = new Intl.DateTimeFormat("en-US", { month: "long" });
/** Undated ideas shown before "Show all". */
const UNSCHEDULED_PREVIEW = 8;

const BAR: Record<TimelineStatus, string> = {
  completed: "bg-[#DBEDDB] text-[#1C3829] dark:bg-[#243D30] dark:text-[#C9E3D3]",
  progress:
    "bg-[#FBF3DB] text-[#5C4317] shadow-[inset_0_0_0_1px_rgba(195,145,22,0.2)] dark:bg-[#3F3322] dark:text-[#F1E1B4] dark:shadow-[inset_0_0_0_1px_rgba(195,145,22,0.25)]",
  planned:
    "bg-[#F6F3F9] text-[#412454] shadow-[inset_0_0_0_1px_rgba(154,109,215,0.33)] dark:bg-[#2B2431] dark:text-[#E2D3F0] dark:shadow-[inset_0_0_0_1px_rgba(154,109,215,0.35)]",
};

const VOTES: Record<TimelineStatus, string> = {
  completed: "opacity-60",
  progress: "text-[#89632A] dark:text-[#D9C48F]",
  planned: "text-[#7A5A92] dark:text-[#BFA7D6]",
};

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

function Bar({
  item,
  bar,
  left,
  width,
  peeked,
  onOpen,
}: {
  item: RequestItemData;
  bar: TimelineBar;
  left: number;
  width: number;
  peeked: boolean;
  onOpen: (slug: string) => void;
}) {
  return (
    <Link
      href={pageHref(item.slug)}
      data-bar={item.slug}
      onClick={(event) => {
        if (!isPlainClick(event) || !canPeek()) return;
        event.preventDefault();
        onOpen(item.slug);
      }}
      style={{ left, width }}
      className={cn(
        "absolute top-0 flex h-8 items-center rounded-[6px]! px-2.5 text-[13px] leading-4 transition-[filter] hover:brightness-[0.97] dark:hover:brightness-110",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        BAR[bar.status],
        bar.openEnd && "[mask-image:linear-gradient(to_right,black_calc(100%-64px),transparent)]",
        // Inside the bar: the fade on an open bar would hide an outline.
        peeked && "shadow-[inset_0_0_0_2px_#2383E2] dark:shadow-[inset_0_0_0_2px_#2383E2]",
      )}
    >
      {/* Stays at the left edge while the timeline scrolls, so a long bar keeps its name in view. */}
      <span className="sticky left-3 flex min-w-0 max-w-full items-center gap-2">
        <StatusIcon status={bar.status} className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate font-medium">{item.title}</span>
        <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", VOTES[bar.status])}>
          <svg aria-hidden viewBox="0 0 10 10" className="size-2">
            <path d="M5 1.5 9 7H1Z" fill="currentColor" />
          </svg>
          {item.upvotes}
          <span className="sr-only">votes</span>
        </span>
      </span>
    </Link>
  );
}

/**
 * The public roadmap as a timeline (Paper "Portal · Roadmap × Notion", 8): a bar per idea across
 * the months, with today marked. A click opens the idea in the side peek, and the timeline
 * scrolls to keep it in sight beside it (Paper "Click A").
 */
export function RoadmapTimeline({ data }: { data: RoadmapTimelineData }) {
  const { from, months, today, rows, unscheduled } = data;
  const x = React.useMemo(() => makeX(from), [from]);
  const scroller = React.useRef<HTMLDivElement>(null);
  const { peekSlug, openPeek, closePeek } = useRequestPeek();

  const order = React.useMemo(() => [...rows.map((r) => r.item), ...unscheduled], [rows, unscheduled]);
  const peekIndex = peekSlug ? order.findIndex((item) => item.slug === peekSlug) : -1;

  // Votes cast in the peek show on the bar and the row.
  const [votes, setVotes] = React.useState<Record<string, { upvotes: number; hasVoted: boolean }>>({});
  const withVotes = React.useCallback(
    (item: RequestItemData) => (votes[item.id] ? { ...item, ...votes[item.id] } : item),
    [votes],
  );
  const handleVote = React.useCallback((id: string, upvotes: number, hasVoted: boolean) => {
    setVotes((current) => ({ ...current, [id]: { upvotes, hasVoted } }));
  }, []);

  const todayX = x(today);
  const [showAllUnscheduled, setShowAllUnscheduled] = React.useState(false);
  // The one open in the peek always shows, even past the preview.
  const peekedHidden = unscheduled.findIndex((item) => item.slug === peekSlug) >= UNSCHEDULED_PREVIEW;
  const shownUnscheduled =
    showAllUnscheduled || peekedHidden ? unscheduled : unscheduled.slice(0, UNSCHEDULED_PREVIEW);

  // Open on today, a third of the way in, so the recent past shows beside what's next.
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = Math.max(0, todayX - el.clientWidth / 3);
  }, [todayX]);

  // The page makes room for the peek, so once it has, bring the idea back into view.
  React.useEffect(() => {
    if (!peekSlug) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const el = scroller.current;
        const bar = el?.querySelector<HTMLElement>(`[data-bar="${CSS.escape(peekSlug)}"]`);
        if (!el || !bar) return;
        const left = bar.offsetLeft;
        const right = left + Math.min(bar.offsetWidth, el.clientWidth - 32);
        if (left < el.scrollLeft + 16 || right > el.scrollLeft + el.clientWidth - 16) {
          el.scrollTo({ left: Math.max(0, left - 24), behavior: "smooth" });
        }
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [peekSlug]);

  const width = months * MONTH;
  const height = HEAD + 12 + Math.max(rows.length, 1) * (ROW + ROW_GAP) + 8;
  const todayMonth = today.slice(0, 7);

  return (
    <div className={cn("flex min-w-0 flex-col", notion.font)}>
      <div
        ref={scroller}
        className="relative -mx-1 overflow-x-auto px-1 [scrollbar-width:thin]"
        role="region"
        aria-label="Roadmap timeline"
      >
        <div className="relative" style={{ width, height }}>
          {Array.from({ length: months }, (_, i) => {
            const month = new Date(dayToDate(from).getFullYear(), dayToDate(from).getMonth() + i, 1);
            const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
            const current = key === todayMonth;
            const label = month.getMonth() === 0 || i === 0 ? `${MONTH_NAME.format(month)} ${month.getFullYear()}` : MONTH_NAME.format(month);
            return (
              <div
                key={key}
                aria-hidden
                className={cn(
                  "absolute top-0 bottom-0 border-l border-[#F1F1EF] dark:border-white/[0.06]",
                  i === months - 1 && "border-r",
                )}
                style={{ left: i * MONTH, width: MONTH }}
              >
                <span
                  className={cn(
                    "block truncate px-2.5 pt-2 text-[13px] leading-4",
                    current ? cn("font-medium", notion.text) : notion.faint,
                  )}
                >
                  {label}
                </span>
              </div>
            );
          })}

          <div
            aria-hidden
            className="absolute bottom-0 w-0.5 bg-[#E16F64]/70"
            style={{ left: todayX, top: HEAD - 4 }}
          />
          <span
            aria-hidden
            className="absolute top-1.5 flex h-5 items-center rounded-[4px] bg-[#E16F64] px-1.5 text-[11px] font-semibold leading-[14px] text-white"
            style={{ left: todayX - 50 }}
          >
            Today
          </span>

          <ol className="absolute inset-x-0 m-0 list-none p-0" style={{ top: HEAD + 12 }}>
            {rows.map(({ item, bar }, index) => {
              const left = x(bar.start);
              const right = x(bar.end) + MONTH / 30;
              const barWidth = Math.min(Math.max(right - left, MIN_BAR), width - left);
              return (
                <li key={item.id} className="absolute inset-x-0" style={{ top: index * (ROW + ROW_GAP), height: ROW }}>
                  <Bar
                    item={withVotes(item)}
                    bar={bar}
                    left={Math.min(left, width - MIN_BAR)}
                    width={barWidth}
                    peeked={item.slug === peekSlug}
                    onOpen={openPeek}
                  />
                </li>
              );
            })}
          </ol>

          {rows.length === 0 ? (
            <p className={cn("absolute m-0 px-2.5 text-sm", notion.faint)} style={{ top: HEAD + 16 }}>
              Nothing on the timeline yet.
            </p>
          ) : null}
        </div>
      </div>
      <p className={cn("m-0 px-2.5 pt-3 text-[13px] leading-4", notion.faint)}>Dates are estimates and can move.</p>

      {unscheduled.length > 0 ? (
        <section aria-label="Planned, no dates yet" className="pt-10">
          <h2 className={cn("m-0 flex items-baseline gap-2 px-2 pb-2 text-sm font-semibold leading-[18px]", notion.text)}>
            Planned, no dates yet
            <span className={cn("font-normal tabular-nums", notion.faint)}>{unscheduled.length}</span>
          </h2>
          <div className="flex flex-col">
            {shownUnscheduled.map((item) => (
              <IdeaRow
                key={`${item.id}:${votes[item.id]?.upvotes ?? ""}`}
                item={withVotes(item)}
                href={pageHref(item.slug)}
                peeked={item.slug === peekSlug}
                showBoard
                onOpen={openPeek}
                onVoteChange={handleVote}
              />
            ))}
          </div>
          {shownUnscheduled.length < unscheduled.length ? (
            <button
              type="button"
              onClick={() => setShowAllUnscheduled(true)}
              className={cn(
                "mt-1 flex h-[30px] w-fit cursor-pointer items-center rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                notion.faint,
                notion.hover,
              )}
            >
              Show all {unscheduled.length}
            </button>
          ) : null}
        </section>
      ) : null}

      <PortalRequestPeek
        slug={peekSlug}
        item={peekIndex >= 0 ? withVotes(order[peekIndex]!) : undefined}
        prevSlug={peekIndex > 0 ? order[peekIndex - 1]?.slug : undefined}
        nextSlug={peekIndex >= 0 ? order[peekIndex + 1]?.slug : undefined}
        position={peekIndex >= 0 ? `${peekIndex + 1} of ${order.length} on the roadmap` : undefined}
        pageHref={peekSlug ? pageHref(peekSlug) : undefined}
        onOpen={openPeek}
        onClose={closePeek}
        onVoteChange={handleVote}
      />
    </div>
  );
}
