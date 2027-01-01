"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type {
  HelpArticleAnalytics,
  HelpArticleEvent,
  HelpArticleEventEffect,
  HelpArticleEventKind,
  HelpSeriesDays,
} from "@featul/api/help/analytics";
import { helpLocale } from "@featul/api/help/locales";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CaretDownIcon, LockIcon } from "@/components/global/icons";
import { GhostMessage } from "@/components/global/GhostEmpty";
import Pricing from "@/components/sidebar/pricing";
import { useWorkspacePlan } from "@/hooks/useWorkspacePlan";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { useHelpArticleAnalytics } from "@/hooks/useHelpTrends";
import { useInBrowser } from "@/hooks/useInBrowser";
import { Meter, helpfulColor } from "./bits";
import { Change, dayLabel, lineClass, number, points, starterClass } from "./trends";

const SERIES_DAYS: HelpSeriesDays[] = [7, 30, 90];

const KINDS: Record<HelpArticleEventKind, { label: string; square: string }> = {
  edit: { label: "Edit", square: "bg-[#91918E]" },
  translation: { label: "Translation", square: "bg-[#9A6DD7]" },
  changelog: { label: "Changelog link", square: "bg-[#2383E2] dark:bg-[#5B97BD]" },
};

const chipClass = "inline-flex h-5 items-center whitespace-nowrap rounded-[4px] px-1.5 text-xs leading-4 tabular-nums";
const chipTone = {
  up: "bg-[#DBEDDB] text-[#1C3829] dark:bg-[#243D30] dark:text-[#C9E3D3]",
  down: "bg-[#FFE2DD] text-[#5D1715] dark:bg-[#522E2A] dark:text-[#F6D3CF]",
  plain: "bg-[#37352F]/[0.06] text-[#5F5E5B] dark:bg-white/[0.06] dark:text-[#9B9B9B]",
};

/** "8.4" under ten a day, whole numbers above. */
const perDay = (value: number) => (value < 10 ? String(Math.round(value * 10) / 10) : number(Math.round(value)));

function effectChip(effect: HelpArticleEventEffect) {
  switch (effect.kind) {
    case "helpful":
      return {
        text: `Helpful ${effect.before}% → ${effect.after}%`,
        tone: effect.after > effect.before ? chipTone.up : chipTone.down,
        title: "Helpful votes in the week before against the week after",
      };
    case "views":
      return effect.sameDay
        ? {
            text: `Views ${perDay(effect.before)}/day → ${number(effect.after)}`,
            tone: effect.after > effect.before ? chipTone.up : chipTone.down,
            title: "Views a day in the week before against views that day",
          }
        : {
            text: `Views ${perDay(effect.before)} → ${perDay(effect.after)}/day`,
            tone: effect.after > effect.before ? chipTone.up : chipTone.down,
            title: "Views a day in the week before against the week after",
          };
    case "soon":
      return { text: "Too soon to tell", tone: chipTone.plain, title: "Less than two days have passed since" };
    default:
      return { text: "No change", tone: chipTone.plain, title: "Views and votes stayed about the same" };
  }
}

type Actions = {
  workspaceSlug: string;
  /** Unset where the version history can't open, such as in the side peek. */
  onSeeVersion?: (versionId: string) => void;
  onOpenLanguage: (locale: string) => void;
};

/** The way into what an event changed, when there is one. */
function EventAction({ event, actions, className }: { event: HelpArticleEvent; actions: Actions; className?: string }) {
  const linkClass = cn("cursor-pointer font-medium text-[#2383E2] hover:underline dark:text-[#5B97BD]", className);
  if (event.kind === "changelog" && event.entryId) {
    return (
      <Link href={`/workspaces/${actions.workspaceSlug}/changelog/${event.entryId}/edit`} className={linkClass}>
        Open the post
      </Link>
    );
  }
  if (event.kind === "translation" && event.locale) {
    const locale = event.locale;
    return (
      <button type="button" onClick={() => actions.onOpenLanguage(locale)} className={linkClass}>
        Open {helpLocale(locale).english}
      </button>
    );
  }
  if (event.kind === "edit" && event.versionId && actions.onSeeVersion) {
    const versionId = event.versionId;
    return (
      <button type="button" onClick={() => actions.onSeeVersion?.(versionId)} className={linkClass}>
        See the change
      </button>
    );
  }
  return null;
}

/**
 * The analytics panel, over the page and the side peek alike. Pass `open` and it slides in from
 * the right with the rest dimmed behind it; the page stays where it is.
 */
export function ArticleAnalyticsDoor({ open, ...props }: { open: boolean } & PanelProps) {
  const inBrowser = useInBrowser();
  const reduced = useReducedMotion();
  if (!inBrowser) return null;
  const target = document.querySelector("[data-peek-frame]") ?? document.body;
  const slide = reduced ? { duration: 0 } : { duration: 0.24, ease: [0.33, 1, 0.68, 1] as const };
  return createPortal(
    <AnimatePresence initial={false}>
      {open ? (
        <div key="analytics">
          <motion.div
            aria-hidden
            onClick={props.onClose}
            className="absolute inset-0 z-[45] bg-[#F7F7F5]/60 dark:bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={slide}
          />
          <motion.div
            className="fixed bottom-0 right-0 z-50 h-(--workspace-frame-height) w-[min(520px,100vw)]"
            initial={{ transform: "translateX(100%)" }}
            animate={{ transform: "translateX(0%)", transitionEnd: { transform: "none" } }}
            exit={{ transform: ["translateX(0%)", "translateX(100%)"], transition: reduced ? { duration: 0 } : { duration: 0.18 } }}
            transition={slide}
          >
            <Panel {...props} />
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    target,
  );
}

type PanelProps = Actions & {
  articleId: string;
  title: string;
  onClose: () => void;
};

function Panel({ workspaceSlug, articleId, title, onClose, onSeeVersion, onOpenLanguage }: PanelProps) {
  const [days, setDays] = useState<HelpSeriesDays>(30);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isError } = useHelpArticleAnalytics(workspaceSlug, articleId, days);
  const plan = useWorkspacePlan(workspaceSlug);
  const [plansOpen, setPlansOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const actions: Actions = { workspaceSlug, onSeeVersion, onOpenLanguage };

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);

  // Escape lets go of the picked event first, then closes. Menus over the panel keep their own.
  const latest = useRef({ selected, onClose });
  latest.current = { selected, onClose };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector("[data-radix-popper-content-wrapper]")) return;
      event.preventDefault();
      if (latest.current.selected) setSelected(null);
      else latest.current.onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const exportDays = () => {
    if (!data) return;
    const lines = ["day,views,helpful,not_helpful", ...data.series.map((d) => `${d.day},${d.views},${d.helpful},${d.notHelpful}`)];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `article-views-${days}-days.csv` });
    link.click();
    URL.revokeObjectURL(url);
  };

  const votes = data ? data.helpful + data.notHelpful : 0;
  const helpful = votes > 0 ? Math.round((data!.helpful / votes) * 100) : null;
  const events = data?.events ?? [];
  const picked = events.find((event) => event.id === selected);

  return (
    <div
      ref={panel}
      role="dialog"
      data-state="open"
      aria-label={`Analytics for ${title || "Untitled"}`}
      tabIndex={-1}
      className={cn(
        "relative flex h-full flex-col bg-background outline-none",
        "shadow-[-12px_0_32px_rgba(15,15,15,0.08)] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.4)]",
        "before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-[#E0E0DD] dark:before:bg-white/[0.12]",
        notion.font,
      )}
    >
      <div className="flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4">
        <BarTip label="Close" shortcut="Esc">
          <button type="button" aria-label="Close analytics" onClick={onClose} className={barButtonClass}>
            <ClosePeekIcon />
          </button>
        </BarTip>
        <span className={cn("pl-1.5 text-sm", notion.text)}>Analytics</span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={exportDays}
          disabled={!data?.allowed}
          className={cn(
            "flex h-7 cursor-pointer items-center rounded-[6px] px-2 text-sm transition-colors disabled:cursor-default disabled:opacity-40",
            notion.text,
            notion.hover,
          )}
        >
          Export
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-3 pb-12 sm:px-10">
        <h2 className={cn("m-0 text-[28px] leading-[34px] font-bold tracking-[-0.02em] text-balance", notion.text)}>
          Views of “{title || "Untitled"}”
        </h2>

        <dl className="m-0 mt-4 flex flex-col">
          <Property label="Period">
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn("-mx-1.5 flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5", notion.hover)}
                >
                  Last {days} days
                  <CaretDownIcon className={cn("size-3", notion.faint)} />
                </button>
              </PopoverTrigger>
              <PopoverContent list align="start" className="w-fit min-w-0">
                <PopoverList>
                  {SERIES_DAYS.map((option) => (
                    <PopoverListItem
                      key={option}
                      role="menuitemradio"
                      aria-checked={option === days}
                      onClick={() => {
                        setDays(option);
                        setSelected(null);
                        setPickerOpen(false);
                      }}
                    >
                      Last {option} days
                      {option === days ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
                    </PopoverListItem>
                  ))}
                </PopoverList>
              </PopoverContent>
            </Popover>
          </Property>
          <Property label="Views">
            {data && data.views === 0 ? (
              <span className={notion.placeholder}>None in {days} days</span>
            ) : data ? (
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-semibold tabular-nums">{number(data.views)}</span>
                <Change now={data.views} before={data.previous} className="text-[13px]" />
                {data.previous > 0 ? <span className={cn("truncate", notion.faint)}>on the {days} days before</span> : null}
              </span>
            ) : (
              <span className={notion.placeholder}>–</span>
            )}
          </Property>
          <Property label="Helpful">
            {helpful !== null ? (
              <span className="flex min-w-0 items-center gap-2">
                <Meter value={helpful} color={helpfulColor(helpful)} className="w-14" />
                <span className="font-semibold tabular-nums">{helpful}%</span>
                <span className={cn("truncate tabular-nums", notion.label)}>
                  {data!.helpful} yes · {data!.notHelpful} no
                </span>
              </span>
            ) : (
              <span className={notion.placeholder}>{data ? `No votes in ${days} days` : "–"}</span>
            )}
          </Property>
        </dl>

        <div className={cn("my-5 border-t", notion.divider)} />

        {data && !data.allowed ? (
          // Paper "Analytics A": the chart's place is the lock ghost over a skeleton chart, and
          // the searches keep their heading with the plan they come with.
          <>
            <ChartLockGhost onPlans={() => setPlansOpen(true)} />
            <SearchesLock onPlans={() => setPlansOpen(true)} initiallyOpen />
          </>
        ) : isError && !data ? (
          <p className={cn("m-0 py-10 text-center text-sm", notion.label)}>Analytics couldn&apos;t load.</p>
        ) : (
          <>
            <Chart data={data} selected={selected} onSelect={setSelected} actions={actions} picked={picked} />

            <Section title="What happened" count={events.length} initiallyOpen>
              {events.length === 0 ? (
                <p className={cn("m-0 py-1 text-sm", notion.faint)}>
                  {data ? `Nothing changed in the last ${days} days. Edits, translations and changelog links show up here.` : ""}
                </p>
              ) : (
                <Timeline events={events} selected={selected} onSelect={setSelected} actions={actions} />
              )}
            </Section>

            {data && !data.searches.allowed ? (
              <SearchesLock onPlans={() => setPlansOpen(true)} />
            ) : (
              <Section title="Searches that find it" count={data?.searches.items.length}>
                {data?.searches.items.length ? (
                  <ul className="m-0 flex list-none flex-col p-0">
                    {data.searches.items.map((item) => (
                      <li key={item.query} className="flex h-8 items-center gap-3 text-sm">
                        <span className={cn("min-w-0 flex-1 truncate", notion.text)}>“{item.query}”</span>
                        <span className={cn("tabular-nums", notion.label)}>{number(item.count)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={cn("m-0 py-1 text-sm", notion.faint)}>No searches in the last {days} days matched this article.</p>
                )}
              </Section>
            )}

            <Section title="Every day" count={data?.series.length}>
              <EveryDay data={data} />
            </Section>
          </>
        )}
      </div>
      <Pricing slug={workspaceSlug} collapsed={false} plan={plan} open={plansOpen} onOpenChange={setPlansOpen} />
    </div>
  );
}

const planButtonClass =
  "inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-[#4D7A1B] px-3 text-[13px] font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#8DBA52] dark:text-[#17230B]";

/** The faint line a chart would draw, behind the lock. */
const SKELETON = "0,92 25,108 50,64 75,72 100,56 125,78 150,42 175,68 200,14 225,62 250,64 275,48 300,30 325,74 350,58 375,84 400,98 440,92";

/** Views per day on a plan without them (Paper "Analytics A"): a skeleton chart under the lock ghost. */
function ChartLockGhost({ onPlans }: { onPlans: () => void }) {
  return (
    <div className="relative flex h-[236px] items-center justify-center overflow-hidden rounded-xl bg-[#F9F9F8] dark:bg-[#202020]">
      <svg aria-hidden viewBox="0 0 440 130" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[170px] w-full">
        <polygon points={`${SKELETON} 440,130 0,130`} className="fill-[#37352F]/[0.03] dark:fill-white/[0.03]" />
        <polyline points={SKELETON} fill="none" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="stroke-[#37352F]/[0.1] dark:stroke-white/[0.1]" />
      </svg>
      <GhostMessage
        kind="chart"
        badge="lock"
        title="Views per day come with Starter"
        line="See which days brought readers and what changed them."
        className="relative px-12 py-6"
      >
        <button type="button" onClick={onPlans} className={cn("mt-2.5", planButtonClass)}>
          See plans
        </button>
      </GhostMessage>
    </div>
  );
}

/** "Searches that find it" below Professional: its heading with the plan, a line and See plans. */
function SearchesLock({ onPlans, initiallyOpen = false }: { onPlans: () => void; initiallyOpen?: boolean }) {
  return (
    <Section
      title="Searches that find it"
      initiallyOpen={initiallyOpen}
      tag={
        <span className={cn("inline-flex h-5 items-center gap-1 rounded-[5px] pr-[7px] pl-[5px] text-xs font-semibold", "bg-[#4D7A1B]/10 dark:bg-[#8DBA52]/[0.14]", starterClass)}>
          <LockIcon size={11} />
          Professional
        </span>
      }
    >
      <p className={cn("m-0 py-1 text-sm", notion.label)}>
        The words people typed that led them here.{" "}
        <button type="button" onClick={onPlans} className={cn("cursor-pointer font-medium hover:underline", starterClass)}>
          See plans
        </button>
      </p>
    </Section>
  );
}

export function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[34px] items-center">
      <dt className={cn("w-[130px] shrink-0 text-sm leading-[18px]", notion.label)}>{label}</dt>
      <dd className={cn("m-0 flex min-w-0 flex-1 items-center text-sm leading-[18px]", notion.text)}>{children}</dd>
    </div>
  );
}

/** A Notion toggle: a heading that folds what's under it. */
export function Section({
  title,
  count,
  tag,
  initiallyOpen = false,
  children,
}: {
  title: string;
  count?: number;
  /** After the title, such as the plan it comes with. */
  tag?: ReactNode;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <section className="mt-5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn("-mx-1.5 flex h-[30px] cursor-pointer items-center gap-2 rounded-[4px] px-1.5", notion.hover)}
      >
        <CaretDownIcon className={cn("size-3 transition-transform", notion.text, !open && "-rotate-90")} />
        <span className={cn("text-[15px] leading-5 font-semibold", notion.text)}>{title}</span>
        {count !== undefined ? <span className={cn("text-[13px] tabular-nums", notion.faint)}>{count}</span> : null}
        {tag}
      </button>
      {open ? <div className="mt-1.5 pl-5">{children}</div> : null}
    </section>
  );
}

const CHART_W = 440;
const CHART_H = 130;

/** Views per day, with a square under each day something happened and a card for the one picked. */
function Chart({
  data,
  selected,
  onSelect,
  actions,
  picked,
}: {
  data?: HelpArticleAnalytics;
  selected: string | null;
  onSelect: (id: string | null) => void;
  actions: Actions;
  picked?: HelpArticleEvent;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const series = data?.series ?? [];
  const line = points(
    series.map((d) => d.views),
    CHART_W,
    CHART_H,
    2,
  );
  const path = line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const position = new Map(series.map((d, i) => [d.day, i]));
  const share = (index: number) => ((line[index]?.[0] ?? 0) / CHART_W) * 100;
  const step = series.length > 1 ? 100 / (series.length - 1) : 0;

  // Events of one day stack, so each keeps a square of its own.
  const stacked = new Map<string, number>();
  const squares = (data?.events ?? []).flatMap((event) => {
    const index = position.get(event.day);
    if (index === undefined) return [];
    const level = stacked.get(event.day) ?? 0;
    stacked.set(event.day, level + 1);
    return [{ event, index, level }];
  });
  const pickedIndex = picked ? position.get(picked.day) : undefined;
  const hovered = hover === null ? undefined : series[hover];
  const dot = hover === null ? undefined : line[hover];

  return (
    <div className="relative">
      <div
        className="relative"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          if (series.length < 2) return;
          const box = event.currentTarget.getBoundingClientRect();
          const at = (event.clientX - box.left) / box.width;
          setHover(Math.max(0, Math.min(series.length - 1, Math.round(at * (series.length - 1)))));
        }}
      >
        <span className={cn("block h-5 text-xs tabular-nums", notion.label)}>
          {hovered ? `${number(hovered.views)} ${hovered.views === 1 ? "view" : "views"} on ${dayLabel(hovered.day)}` : ""}
        </span>
        <div className="relative">
          {pickedIndex !== undefined ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 bg-[#2383E2]/[0.08] dark:bg-[#5B97BD]/[0.12]"
              style={{ left: `calc(${share(pickedIndex)}% - ${step / 2}%)`, width: `${Math.max(step, 1.5)}%` }}
            />
          ) : null}
          <svg
            role="img"
            aria-label={data ? `${number(data.views)} views over the last ${data.days} days` : "Loading views"}
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className={cn("block h-[130px] w-full", lineClass, !data && "opacity-0")}
          >
            {series.length > 1 ? (
              <>
                <polygon points={`${path} ${CHART_W - 2},${CHART_H} 2,${CHART_H}`} fill="currentColor" fillOpacity={0.1} />
                <polyline
                  points={path}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            ) : null}
          </svg>
          {dot ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-px bg-[#37352F]/15 dark:bg-white/20"
                style={{ left: `${(dot[0] / CHART_W) * 100}%` }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2383E2] ring-2 ring-background dark:bg-[#5B97BD]"
                style={{ left: `${(dot[0] / CHART_W) * 100}%`, top: `${(dot[1] / CHART_H) * 100}%` }}
              />
            </>
          ) : null}
          {squares.map(({ event, index, level }) => (
            <BarTip key={event.id} label={`${event.title}, ${dayLabel(event.day)}`}>
              <button
                type="button"
                aria-label={`${event.title}, ${dayLabel(event.day)}`}
                aria-pressed={event.id === selected}
                onPointerMove={(e) => e.stopPropagation()}
                onClick={() => onSelect(event.id === selected ? null : event.id)}
                className={cn(
                  "absolute size-3 -translate-x-1/2 cursor-pointer rounded-[3px] border-2 border-background focus-visible:outline-2 focus-visible:outline-ring",
                  KINDS[event.kind].square,
                  event.id === selected && "ring-2 ring-[#2383E2] dark:ring-[#5B97BD]",
                )}
                style={{ left: `${share(index)}%`, bottom: `${-6 + level * 13}px` }}
              />
            </BarTip>
          ))}
        </div>
      </div>
      <div className={cn("mt-2 flex justify-between text-xs tabular-nums", notion.faint)}>
        <span>{series[0] ? dayLabel(series[0].day) : ""}</span>
        <span>{series.length > 2 ? dayLabel(series[Math.floor((series.length - 1) / 2)]!.day) : ""}</span>
        <span>Today</span>
      </div>

      {picked && pickedIndex !== undefined ? (
        <EventCard event={picked} actions={actions} at={share(pickedIndex)} onClose={() => onSelect(null)} />
      ) : null}
    </div>
  );
}

/** The picked event, beside its square: what happened and what it did. */
function EventCard({
  event,
  actions,
  at,
  onClose,
}: {
  event: HelpArticleEvent;
  actions: Actions;
  /** Where its square is, as a share of the chart's width. */
  at: number;
  onClose: () => void;
}) {
  const chip = effectChip(event.effect);
  const right = at > 52;
  return (
    <div
      role="group"
      aria-label={event.title}
      className={cn(
        "absolute top-4 z-10 flex w-[228px] flex-col gap-1.5 rounded-[8px] bg-background px-3 py-2.5 text-sm",
        "shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_6px_18px_rgba(15,15,15,0.1)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_6px_18px_rgba(0,0,0,0.4)]",
      )}
      style={right ? { right: `calc(${100 - at}% + 14px)` } : { left: `calc(${at}% + 14px)` }}
    >
      <div className="flex items-center gap-1.5">
        <span aria-hidden className={cn("size-2 rounded-[2px]", KINDS[event.kind].square)} />
        <span className={cn("min-w-0 flex-1 truncate text-xs", notion.label)}>
          {KINDS[event.kind].label} · {dayLabel(event.day)}
        </span>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className={cn("-mr-1 flex size-5 cursor-pointer items-center justify-center rounded-[4px] text-xs", notion.faint, notion.hover)}
        >
          ✕
        </button>
      </div>
      <span className={cn("leading-[18px] font-semibold", notion.text)}>{event.title}</span>
      {event.detail ? <span className={cn("text-xs", notion.label)}>{event.detail}</span> : null}
      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
        <span title={chip.title} className={cn(chipClass, chip.tone)}>
          {chip.text}
        </span>
        <EventAction event={event} actions={actions} />
      </div>
    </div>
  );
}

/** Every event, newest first, on a line with the square of its kind. */
function Timeline({
  events,
  selected,
  onSelect,
  actions,
}: {
  events: HelpArticleEvent[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  actions: Actions;
}) {
  return (
    <ol className="relative m-0 flex list-none flex-col p-0">
      <span aria-hidden className="absolute top-3 bottom-3 left-[5px] w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
      {events.map((event) => {
        const chip = effectChip(event.effect);
        const on = event.id === selected;
        return (
          <li key={event.id} className="relative pl-6">
            <span
              aria-hidden
              className={cn(
                "absolute top-[11px] left-0 size-3 rounded-[3px] border-2 border-background",
                KINDS[event.kind].square,
                on && "ring-2 ring-[#2383E2] dark:ring-[#5B97BD]",
              )}
            />
            <div className={cn("-mx-2 flex flex-col gap-1 rounded-[6px] px-2 py-1.5", on && "bg-[#2383E2]/[0.06] dark:bg-[#5B97BD]/[0.1]")}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(on ? null : event.id)}
                className="flex cursor-pointer items-baseline gap-3 text-left text-sm"
              >
                <span className={cn("min-w-0 flex-1 leading-[18px] font-medium", notion.text)}>{event.title}</span>
                <span className={cn("shrink-0 text-[13px] tabular-nums", notion.label)}>{dayLabel(event.day)}</span>
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span title={chip.title} className={cn(chipClass, chip.tone)}>
                  {chip.text}
                </span>
                {event.detail ? <span className={notion.faint}>{event.detail}</span> : null}
                <EventAction event={event} actions={actions} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Each day's views and votes, newest first. */
function EveryDay({ data }: { data?: HelpArticleAnalytics }) {
  if (!data) return null;
  const rows = [...data.series].reverse();
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className={cn("border-b text-left text-[13px]", notion.divider, notion.label)}>
          <th className="h-8 font-medium">Day</th>
          <th className="h-8 w-20 text-right font-medium">Views</th>
          <th className="h-8 w-24 text-right font-medium">Helpful</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((day, index) => {
          const votes = day.helpful + day.notHelpful;
          return (
            <tr key={day.day} className={cn("border-b last:border-0", notion.divider)}>
              <td className={cn("h-8", notion.text)}>{index === 0 ? "Today" : index === 1 ? "Yesterday" : dayLabel(day.day)}</td>
              <td className={cn("h-8 text-right tabular-nums", day.views === 0 ? notion.placeholder : notion.text)}>
                {number(day.views)}
              </td>
              <td className={cn("h-8 text-right tabular-nums", votes === 0 ? notion.placeholder : notion.text)}>
                {votes === 0 ? "–" : `${Math.round((day.helpful / votes) * 100)}%`}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
