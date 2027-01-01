"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type {
  HelpArticleAnalytics,
  HelpArticleDay,
  HelpArticleEvent,
  HelpArticleEventEffect,
  HelpArticleEventKind,
  HelpSeriesDays,
} from "@featul/api/help/analytics";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "@featul/api/help/locales";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CaretDownIcon, LockIcon } from "@/components/global/icons";
import { GhostMessage, cardGhostSurface } from "@/components/global/GhostEmpty";
import { flatCardClass, floatingCardClass } from "@featul/ui/lib/overlay";
import Pricing from "@/components/sidebar/pricing";
import { useWorkspacePlan } from "@/hooks/useWorkspacePlan";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { useHelpArticleAnalytics } from "@/hooks/useHelpTrends";
import { useInBrowser } from "@/hooks/useInBrowser";
import type { HelpArticleLanguage } from "../types";
import { Meter, helpfulColor } from "./bits";
import { LanguageMenu, type TranslateFrom } from "./languages";
import { DayBars, IconTile, Moment, NextStep, StepBody, StepRow, longDay, stepButtonClass, type Glyph, type Tone } from "./moments";
import { Change, dayLabel, number, starterClass } from "./trends";

const SERIES_DAYS: HelpSeriesDays[] = [7, 30, 90];

const KINDS: Record<HelpArticleEventKind, { label: string; square: string; glyph: Glyph; tone: Tone }> = {
  edit: { label: "Edit", square: "bg-[#91918E]", glyph: "pencil", tone: "gray" },
  translation: { label: "Translation", square: "bg-[#9A6DD7]", glyph: "globe", tone: "purple" },
  changelog: { label: "Changelog link", square: "bg-[#2383E2] dark:bg-[#5B97BD]", glyph: "megaphone", tone: "blue" },
};

const localeChipClass = cn(
  "inline-flex h-5 cursor-pointer items-center whitespace-nowrap rounded-[4px] px-1.5 text-xs leading-4 transition-[filter] hover:brightness-95 dark:hover:brightness-125",
  "bg-[#9A6DD7]/[0.14] text-[#6940A5] dark:bg-[#492F64] dark:text-[#E3D2F2]",
);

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
  /** The article's languages, for Add a translation; left out where it can't start one. */
  languages?: HelpArticleLanguage[];
  onCreateLanguage?: (locale: string, from: TranslateFrom) => void;
};

function Panel({ workspaceSlug, articleId, title, onClose, onSeeVersion, onOpenLanguage, languages, onCreateLanguage }: PanelProps) {
  const [days, setDays] = useState<HelpSeriesDays>(30);
  const [pickerOpen, setPickerOpen] = useState(false);
  // The day picked on the chart or in the timeline; its card stays open over the chart.
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isError } = useHelpArticleAnalytics(workspaceSlug, articleId, days);
  const plan = useWorkspacePlan(workspaceSlug);
  const [plansOpen, setPlansOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const actions: Actions = { workspaceSlug, onSeeVersion, onOpenLanguage };

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);

  // Escape lets go of the picked day first, then closes. Menus over the panel keep their own.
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
  const series = data?.allowed ? data.series : [];
  const viewedDays = series.filter((day) => day.views > 0).length;
  const busiest = series.reduce<HelpArticleDay | undefined>((best, day) => (day.views > (best?.views ?? 0) ? day : best), undefined);
  const items = timelineOf(events, series);
  const pick = (day: string) => setSelected(selected === day ? null : day);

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
          <Property label="Days with views">
            {data?.allowed ? (
              <span className="tabular-nums">
                {viewedDays} of {days} days
              </span>
            ) : (
              <span className={notion.placeholder}>–</span>
            )}
          </Property>
          <Property label="Busiest day">
            {busiest ? (
              <span className="truncate tabular-nums">
                {longDay(busiest.day)} · {number(busiest.views)} {busiest.views === 1 ? "view" : "views"}
              </span>
            ) : (
              <span className={notion.placeholder}>{data?.allowed ? `No views in ${days} days` : "–"}</span>
            )}
          </Property>
          <Property label="Rank">
            {data?.rank ? (
              <span className="tabular-nums">
                #{data.rank.position} of {data.rank.total} {data.rank.total === 1 ? "article" : "articles"}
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
            <ViewsChart data={data} selected={selected} onSelect={setSelected} actions={actions} />

            <Section title="What happened" count={items.length} initiallyOpen>
              {items.length === 0 ? (
                <p className={cn("m-0 py-1 text-sm", notion.faint)}>
                  {data ? `Nothing changed in the last ${days} days. Edits, translations and changelog links show up here.` : ""}
                </p>
              ) : (
                <ol className="m-0 flex list-none flex-col p-0">
                  {items.map((item, index) => {
                    // The picked day's rows read as one block.
                    const on = item.day === selected;
                    const joinTop = on && items[index - 1]?.day === item.day;
                    const joinBottom = on && items[index + 1]?.day === item.day;
                    return item.type === "peak" ? (
                      <Moment
                        key={item.key}
                        glyph="rise"
                        tone="blue"
                        title={`Peaked at ${number(item.views)} views`}
                        aside={dayLabel(item.day)}
                        active={on}
                        joinTop={joinTop}
                        joinBottom={joinBottom}
                        onClick={() => pick(item.day)}
                      >
                        <span className="flex">
                          <span className={cn(chipClass, chipTone.plain)}>{item.usual}</span>
                        </span>
                      </Moment>
                    ) : (
                      <Moment
                        key={item.key}
                        glyph={KINDS[item.kind].glyph}
                        tone={KINDS[item.kind].tone}
                        title={item.title}
                        aside={dayLabel(item.day)}
                        active={on}
                        joinTop={joinTop}
                        joinBottom={joinBottom}
                        onClick={() => pick(item.day)}
                      >
                        <RowBody row={item} actions={actions} />
                      </Moment>
                    );
                  })}
                </ol>
              )}
            </Section>

            {data ? (
              <NextStep>
                <StepRow glyph="pencil" tone="gray" title="Edit the article" reason={editReason(data, helpful)} onClick={onClose} />
                {languages && onCreateLanguage ? (
                  <LanguageMenu
                    languages={languages}
                    locale={HELP_ORIGINAL_LOCALE}
                    onOpen={onOpenLanguage}
                    onCreate={onCreateLanguage}
                    addOnly
                  >
                    <button type="button" className={stepButtonClass}>
                      <StepBody glyph="globe" tone="purple" title="Add a translation" reason={translationReason(data, languages)} />
                    </button>
                  </LanguageMenu>
                ) : null}
                <StepRow
                  glyph="megaphone"
                  tone="blue"
                  title="Link it from a changelog post"
                  reason={changelogReason(data)}
                  href={`/workspaces/${workspaceSlug}/changelog/new`}
                />
              </NextStep>
            ) : null}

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
          </>
        )}
      </div>
      <Pricing slug={workspaceSlug} collapsed={false} plan={plan} open={plansOpen} onOpenChange={setPlansOpen} />
    </div>
  );
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function editReason(data: HelpArticleAnalytics, helpful: number | null) {
  if (data.notHelpful > 0) return `${plural(data.notHelpful, "reader", "readers")} said it didn’t help in the last ${data.days} days`;
  if (helpful !== null) return `${helpful}% found it helpful in the last ${data.days} days`;
  return `No votes in the last ${data.days} days`;
}

function translationReason(data: HelpArticleAnalytics, languages: HelpArticleLanguage[]) {
  const names = data.missingLocales.map((locale) => helpLocale(locale).english);
  if (names.length === 1) return `It’s not in ${names[0]} yet`;
  if (names.length === 2) return `It’s not in ${names[0]} or ${names[1]} yet`;
  if (names.length > 2) return `It’s not in ${names[0]}, ${names[1]} or ${names.length - 2} more yet`;
  if (languages.length === 0) return `Only in ${helpLocale(HELP_ORIGINAL_LOCALE).english} so far`;
  return `In ${languages.length + 1} languages so far`;
}

function changelogReason(data: HelpArticleAnalytics) {
  const last = data.events.find((event) => event.kind === "changelog");
  if (!last) return `No changelog post links to it in the last ${data.days} days`;
  const effect = last.effect;
  if (effect.kind === "views" && effect.after > effect.before) {
    if (effect.before > 0) return `The last link brought ${Math.round((effect.after / effect.before) * 10) / 10}× its usual views`;
    return `The last link brought ${plural(effect.after, "view", "views")} in a day`;
  }
  return `Last linked ${dayLabel(last.day)}`;
}

const planButtonClass =
  "inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-[#4D7A1B] px-3 text-[13px] font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#8DBA52] dark:text-[#17230B]";

/** The faint line a chart would draw, behind the lock. */
const SKELETON = "0,92 25,108 50,64 75,72 100,56 125,78 150,42 175,68 200,14 225,62 250,64 275,48 300,30 325,74 350,58 375,84 400,98 440,92";

/** Views per day on a plan without them (Paper "Analytics A"): a skeleton chart under the lock ghost. */
function ChartLockGhost({ onPlans }: { onPlans: () => void }) {
  return (
    <div className={cn("relative flex h-[236px] items-center justify-center overflow-hidden", flatCardClass)}>
      <svg aria-hidden viewBox="0 0 440 130" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[170px] w-full">
        <polygon points={`${SKELETON} 440,130 0,130`} className="fill-[#37352F]/[0.03] dark:fill-white/[0.03]" />
        <polyline points={SKELETON} fill="none" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="stroke-[#37352F]/[0.1] dark:stroke-white/[0.1]" />
      </svg>
      <GhostMessage
        kind="chart"
        badge="lock"
        title="Views per day come with Starter"
        line="See which days brought readers and what changed them."
        className={cn("relative px-12 py-6", cardGhostSurface)}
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

/** What happened, as the timeline shows it: a day's translations are one row. */
type EventRow = { type: "events"; key: string; day: string; kind: HelpArticleEventKind; title: string; events: HelpArticleEvent[] };
type PeakRow = { type: "peak"; key: string; day: string; views: number; usual: string };

function rowsOf(events: HelpArticleEvent[]): EventRow[] {
  const rows: EventRow[] = [];
  const translated = new Map<string, EventRow>();
  for (const event of events) {
    if (event.kind === "translation") {
      const group = translated.get(event.day);
      if (group) {
        group.events.push(event);
        group.title = `Translated into ${group.events.length} languages`;
        continue;
      }
      const row: EventRow = { type: "events", key: `translations:${event.day}`, day: event.day, kind: "translation", title: event.title, events: [event] };
      translated.set(event.day, row);
      rows.push(row);
      continue;
    }
    rows.push({ type: "events", key: event.id, day: event.day, kind: event.kind, title: event.title, events: [event] });
  }
  return rows;
}

/** The period's busiest day, when it stood well above the rest. */
function peakOf(series: HelpArticleDay[]): PeakRow | null {
  if (series.length < 2) return null;
  const total = series.reduce((sum, day) => sum + day.views, 0);
  const peak = series.reduce((best, day) => (day.views > best.views ? day : best), series[0]!);
  const usual = (total - peak.views) / (series.length - 1);
  if (peak.views < 5 || usual <= 0) return null;
  const ratio = peak.views / usual;
  if (ratio < 2) return null;
  return {
    type: "peak",
    key: "peak",
    day: peak.day,
    views: peak.views,
    usual: ratio < 2.5 ? "About twice its usual day" : `About ${Math.round(ratio)} times its usual day`,
  };
}

/** Newest first; a peak goes before what happened on its day. */
function timelineOf(events: HelpArticleEvent[], series: HelpArticleDay[]): (EventRow | PeakRow)[] {
  const rows: (EventRow | PeakRow)[] = rowsOf(events);
  const peak = peakOf(series);
  if (peak) {
    const at = rows.findIndex((row) => row.day <= peak.day);
    rows.splice(at === -1 ? rows.length : at, 0, peak);
  }
  return rows;
}

/** Under a row's title: the languages of a day's translations, what it did, and the way in. */
function RowBody({ row, actions }: { row: EventRow; actions: Actions }) {
  const first = row.events[0]!;
  const chip = effectChip(first.effect);
  const grouped = row.events.length > 1;
  return (
    <>
      {grouped ? <LocaleChips events={row.events} actions={actions} /> : null}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span title={chip.title} className={cn(chipClass, chip.tone)}>
          {chip.text}
        </span>
        {!grouped && first.detail ? <span className={notion.faint}>{first.detail}</span> : null}
        {!grouped ? <EventAction event={first} actions={actions} /> : null}
      </div>
    </>
  );
}

function LocaleChips({ events, actions }: { events: HelpArticleEvent[]; actions: Actions }) {
  return (
    <span className="flex flex-wrap gap-1">
      {events.map((event) =>
        event.locale ? (
          <button
            key={event.id}
            type="button"
            onClick={() => actions.onOpenLanguage(event.locale!)}
            title={event.detail ?? `Open ${helpLocale(event.locale).english}`}
            className={cn(localeChipClass, event.detail && "opacity-70")}
          >
            {helpLocale(event.locale).english}
          </button>
        ) : null,
      )}
    </span>
  );
}

const KIND_ORDER: HelpArticleEventKind[] = ["translation", "changelog", "edit"];

/** The kind most of a day's events are, to colour its mark. */
function mainKind(events: HelpArticleEvent[]) {
  return KIND_ORDER.reduce((best, kind) =>
    events.filter((event) => event.kind === kind).length > events.filter((event) => event.kind === best).length ? kind : best,
  );
}

const changes = (count: number) => plural(count, "change", "changes");

/**
 * Views per day as bars (Paper "Article analytics · Combined A"). Under them, one mark a day
 * something happened: a square for one event, a count for more. Hovering a mark shows the day's
 * card; a click keeps it open.
 */
function ViewsChart({
  data,
  selected,
  onSelect,
  actions,
}: {
  data?: HelpArticleAnalytics;
  selected: string | null;
  onSelect: (day: string | null) => void;
  actions: Actions;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [markHover, setMarkHover] = useState<string | null>(null);
  // A short wait before the hovered card closes, so the pointer can cross from the mark onto it.
  const closing = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const showMark = (day: string) => {
    window.clearTimeout(closing.current);
    setMarkHover(day);
  };
  const hideMark = () => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => setMarkHover(null), 160);
  };
  const series = data?.series ?? [];
  const position = new Map(series.map((day, index) => [day.day, index]));
  const byDay = new Map<string, HelpArticleEvent[]>();
  for (const event of data?.events ?? []) {
    if (!position.has(event.day)) continue;
    byDay.set(event.day, [...(byDay.get(event.day) ?? []), event]);
  }
  const most = Math.max(0, ...series.map((day) => day.views));
  const peakAt = most > 0 ? series.findIndex((day) => day.views === most) : null;
  const selectedAt = selected ? (position.get(selected) ?? null) : null;
  const active = hover ?? selectedAt ?? peakAt;
  const shown = active === null ? undefined : series[active];
  const share = (index: number) => ((index + 0.5) / Math.max(series.length, 1)) * 100;
  const cardDay = markHover ?? selected;
  const cardAt = cardDay ? position.get(cardDay) : undefined;

  const head = shown ? (
    <>
      <span className={cn("font-semibold", notion.text)}>{longDay(shown.day)}</span> · {plural(shown.views, "view", "views")}
      {shown.helpful + shown.notHelpful ? ` · ${shown.helpful} yes · ${shown.notHelpful} no` : ""}
      {byDay.get(shown.day)?.length ? ` · ${changes(byDay.get(shown.day)!.length)}` : ""}
    </>
  ) : data ? (
    `No views in the last ${data.days} days`
  ) : (
    ""
  );

  return (
    <div className={cn("relative", !data && "opacity-0")}>
      <DayBars
        bars={series.map((day) => ({ day: day.day, parts: [{ value: day.views, className: "bg-[#2383E2] dark:bg-[#5B97BD]" }] }))}
        active={active}
        onHover={setHover}
        label={data ? `${number(data.views)} views over the last ${data.days} days` : "Loading views"}
        head={head}
        legend={[{ label: "Views", className: "bg-[#2383E2] dark:bg-[#5B97BD]" }]}
        below={
          <div className="relative h-4">
            {[...byDay].map(([day, events]) => {
              const index = position.get(day)!;
              const kind = events.length === 1 ? events[0]!.kind : mainKind(events);
              const label = events.length === 1 ? `${events[0]!.title}, ${dayLabel(day)}` : `${changes(events.length)} on ${dayLabel(day)}`;
              const on = day === selected;
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={label}
                  aria-pressed={on}
                  onPointerEnter={() => showMark(day)}
                  onPointerLeave={hideMark}
                  onFocus={() => showMark(day)}
                  onBlur={hideMark}
                  onClick={() => onSelect(on ? null : day)}
                  className={cn(
                    "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-2 focus-visible:outline-ring",
                    KINDS[kind].square,
                    events.length === 1
                      ? "size-2.5 rounded-[3px]"
                      : "flex h-4 min-w-4 items-center justify-center rounded-[4px] px-1 text-[10px] leading-4 font-semibold text-white tabular-nums",
                    on && "ring-2 ring-[#2383E2] ring-offset-1 ring-offset-background dark:ring-[#5B97BD]",
                  )}
                  style={{ left: `${share(index)}%` }}
                >
                  {events.length > 1 ? events.length : null}
                </button>
              );
            })}
          </div>
        }
      />

      {cardDay && cardAt !== undefined && byDay.get(cardDay) ? (
        <DayCard
          day={series[cardAt]!}
          events={byDay.get(cardDay)!}
          actions={actions}
          at={share(cardAt)}
          pinned={cardDay === selected}
          onClose={() => onSelect(null)}
          onPointerEnter={() => window.clearTimeout(closing.current)}
          onPointerLeave={() => {
            if (markHover) hideMark();
          }}
        />
      ) : null}
    </div>
  );
}

/** A day on the chart: its views and everything that happened, the translations as one row. */
function DayCard({
  day,
  events,
  actions,
  at,
  pinned,
  onClose,
  onPointerEnter,
  onPointerLeave,
}: {
  day: HelpArticleDay;
  events: HelpArticleEvent[];
  actions: Actions;
  /** Where its mark is, as a share of the chart's width. */
  at: number;
  pinned: boolean;
  onClose: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  const right = at > 52;
  return (
    <div
      role="group"
      aria-label={`${longDay(day.day)}, ${changes(events.length)}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onPointerMove={(event) => event.stopPropagation()}
      className={cn(
        // Its foot sits just above the bars' baseline, clear of the marks, so it never covers the one it opened from.
        // The Next step card's colour and faint edge, with a soft shadow to lift it off the bars.
        "absolute bottom-[56px] z-10 flex w-[280px] flex-col gap-2 px-3 py-2.5 text-sm",
        floatingCardClass,
      )}
      style={right ? { right: `calc(${100 - at}% - 8px)` } : { left: `calc(${at}% - 8px)` }}
    >
      <div className="flex items-center gap-2">
        <span className={cn("min-w-0 flex-1 truncate text-[13px] font-semibold", notion.text)}>
          {longDay(day.day)} · {changes(events.length)}
        </span>
        <span className={cn("shrink-0 text-xs tabular-nums", notion.label)}>{plural(day.views, "view", "views")}</span>
        {pinned ? (
          <BarTip label="Close" shortcut="Esc">
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className={cn("-mr-1 flex size-5 cursor-pointer items-center justify-center rounded-[4px] text-xs", notion.faint, notion.hover)}
            >
              ✕
            </button>
          </BarTip>
        ) : null}
      </div>
      {rowsOf(events).map((row) => (
        <div key={row.key} className="flex gap-2">
          <IconTile glyph={KINDS[row.kind].glyph} tone={KINDS[row.kind].tone} className="size-[22px] rounded-[6px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
            <div className="flex items-baseline gap-2">
              <span className={cn("min-w-0 flex-1 text-[13px] leading-[18px]", notion.text)}>{row.title}</span>
              {row.events.length === 1 ? <EventAction event={row.events[0]!} actions={actions} className="shrink-0 text-xs" /> : null}
            </div>
            {row.events.length > 1 ? <LocaleChips events={row.events} actions={actions} /> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
