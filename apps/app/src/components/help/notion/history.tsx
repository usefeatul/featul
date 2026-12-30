"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { diffVersions, type DiffLine } from "@featul/api/help/diff";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "@featul/api/help/locales";
import type { JSONContent } from "@featul/editor";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { Switch } from "@featul/ui/components/switch";
import { cn } from "@featul/ui/lib/utils";
import { HelpArticleBody } from "@/components/subdomain/help/HelpArticleBody";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DownIcon, SidePeekIcon, UpIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { PeekDivider, peekColumn, peekTitleClass, textActionClass } from "@/components/global/peek/blocks";
import { ArrowBackIcon, CaretDownIcon } from "@/components/global/icons";
import { helpVersionsKey, useHelpVersion, useHelpVersions, type HelpVersionSummary } from "@/hooks/useHelpVersions";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import type { HelpArticleLanguage, HelpArticleRecord } from "../types";
import { LanguageFlag } from "./flags";
import { LanguageMenu, type TranslateFrom } from "./languages";

const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const monthDayYear = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });
const shortMonthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

/** "Today", "Yesterday", "December 18". */
function dayLabel(value: string | Date) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return (date.getFullYear() === now.getFullYear() ? monthDay : monthDayYear).format(date);
}

/** "Today, 14:02" or "Dec 18, 09:40". */
function stamp(value: string | Date) {
  const date = new Date(value);
  const day = date.toDateString() === new Date().toDateString() ? "Today" : shortMonthDay.format(date);
  return `${day}, ${clock.format(date)}`;
}

/** "today at 2:14 PM" or "Dec 18 at 9:40 AM". */
function changedAt(value: string | Date) {
  const day = dayLabel(value);
  const name = day === "Today" || day === "Yesterday" ? day.toLowerCase() : shortMonthDay.format(new Date(value));
  return `${name} at ${clock.format(new Date(value))}`;
}

function did(version: HelpVersionSummary) {
  const translation = version.locale !== HELP_ORIGINAL_LOCALE;
  if (version.kind === "created") {
    return translation ? `started the ${helpLocale(version.locale).english} draft` : "created the article";
  }
  if (version.kind === "published") return "published";
  if (version.kind === "restored") {
    return version.restoredFrom ? `restored the version of ${stamp(version.restoredFrom)}` : "restored a version";
  }
  return "edited";
}

function Editor({ version, className }: { version: Pick<HelpVersionSummary, "editorId" | "editorName" | "editorImage">; className?: string }) {
  const name = version.editorName || "Someone";
  return (
    <Avatar className={cn("relative size-5 shrink-0 rounded-[999px] bg-muted", className)}>
      <AvatarImage src={version.editorImage || randomAvatarUrl(version.editorId ?? name)} alt="" />
      <AvatarFallback className="text-[9px]">{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}

function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="flex shrink-0 gap-2.5 text-[13px] tabular-nums">
      {added ? <span className="text-[#6C9B7D]">+{added}</span> : null}
      {removed ? <span className="text-[#E5737A]">−{removed}</span> : null}
    </span>
  );
}

const live = cn("inline-flex h-5 shrink-0 items-center rounded-[5px] px-1.5 text-xs", notionChip.green.chip);

/** Shows on hover or focus; touch screens always see it. */
const openButton = cn(
  "inline-flex h-[22px] items-center gap-1 rounded-[5px] border border-(--button-edge) bg-(--button-fill) shadow-(--button-light) px-1.5 text-[11px] font-semibold tracking-[0.04em] uppercase opacity-0 hover:bg-(--button-hover) group-hover:opacity-100 group-focus-visible:opacity-100 max-md:opacity-100",
  notion.text,
);

const rowClass = cn(
  "group flex w-full cursor-pointer items-center gap-3 rounded-[6px] px-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.hover,
);

/** The latest few versions, under the article. */
export function HistorySection({
  workspaceSlug,
  articleId,
  published,
  openId,
  onOpen,
  onSeeAll,
}: {
  workspaceSlug: string;
  articleId: string;
  published: boolean;
  /** The version showing in the panel. */
  openId?: string;
  onOpen: (versionId: string) => void;
  onSeeAll: () => void;
}) {
  const { data: versions, isError } = useHelpVersions(workspaceSlug, articleId, HELP_ORIGINAL_LOCALE);
  if (isError) return null;

  return (
    <section aria-label="Version history" className={cn("pt-9", notion.text)}>
      <div className="flex flex-wrap items-baseline gap-x-2.5 pb-2">
        <h2 className="m-0 text-xl font-semibold leading-7 tracking-[-0.01em]">Version history</h2>
        {versions ? (
          <span className={cn("text-sm", notion.faint)}>
            {versions.length} {versions.length === 1 ? "version" : "versions"} · English
          </span>
        ) : null}
        <button
          type="button"
          onClick={onSeeAll}
          className={cn("ml-auto cursor-pointer text-sm transition-colors hover:text-[#37352F] dark:hover:text-[#D4D4D4]", notion.label)}
        >
          See all
        </button>
      </div>
      {versions?.slice(0, 3).map((version, index) => (
        <button
          key={version.id}
          type="button"
          aria-pressed={version.id === openId}
          onClick={() => onOpen(version.id)}
          className={cn(rowClass, "-mx-2 h-[38px] w-[calc(100%+16px)] px-2", version.id === openId && "bg-[#37352F]/[0.06] dark:bg-white/[0.06]")}
        >
          <Editor version={version} />
          <span className="min-w-0 truncate text-[15px]">
            {version.editorName || "Someone"} <span className={notion.label}>{did(version)}</span>
          </span>
          {index === 0 && published ? <span className={live}>Live</span> : null}
          <span className={cn(openButton, "ml-auto")}>
            <SidePeekIcon className="size-3" />
            Open
          </span>
          {/* A shared width, so the dates end on the page's right edge and the buttons stack. */}
          <span className={cn("min-w-32 shrink-0 text-right text-[13px] tabular-nums", notion.faint)}>
            {stamp(version.updatedAt)}
          </span>
        </button>
      ))}
    </section>
  );
}

const lineTone = {
  same: "",
  added: "bg-[#DBEDDB] dark:bg-[#243D30]",
  removed: "bg-[#FFE2DD] line-through decoration-[#E5737A] dark:bg-[#3E2624]",
};

/** Two versions as one text: what went is struck through, what came is marked. */
function Changes({ lines }: { lines: DiffLine[] }) {
  // The title heads the panel, so it only shows here when it changed.
  const shown = lines.filter((line) => !(line.kind === "title" && line.change === "same"));
  return (
    <div className="flex flex-col">
      {shown.map((line, index) => (
        <div
          key={index}
          style={line.kind === "item" ? { paddingLeft: 6 + line.level * 24 } : undefined}
          className={cn(
            "-mx-1.5 rounded-[5px] px-1.5 py-0.5 text-base leading-[26px] wrap-break-word",
            line.kind === "title" && "text-2xl font-bold leading-8",
            line.kind === "summary" && notion.label,
            line.kind === "heading" && "mt-4 mb-1 font-semibold",
            line.kind === "heading" && (line.level <= 2 ? "text-xl leading-7" : "text-lg leading-7"),
            line.kind === "quote" && "rounded-l-none border-l-[3px] border-current pl-3",
            line.kind === "code" && "font-mono text-sm",
            line.kind === "media" && cn("text-sm", notion.label),
            lineTone[line.change],
          )}
        >
          {line.change === "same" ? null : <span className="sr-only">{line.change === "added" ? "Added: " : "Removed: "}</span>}
          {line.marker ? <span className="pr-1.5 tabular-nums">{line.marker}</span> : null}
          {line.text}
        </div>
      ))}
    </div>
  );
}

/** How many changed lines the list shows before the version has to be opened. */
const EXCERPT = 6;

/** Only what changed, for under the list of versions. */
function Excerpt({ lines }: { lines: DiffLine[] }) {
  const changed = lines.filter((line) => line.change !== "same");
  if (changed.length === 0) return <p className="m-0 text-sm opacity-60">Nothing changed in the text.</p>;
  return (
    <>
      {changed.slice(0, EXCERPT).map((line, index) => (
        <p key={index} className={cn("m-0 my-0.5 max-w-full rounded-[4px] px-1 text-base leading-[26px] wrap-break-word", lineTone[line.change])}>
          <span className="sr-only">{line.change === "added" ? "Added: " : "Removed: "}</span>
          {line.marker ? <span className="pr-1.5 tabular-nums">{line.marker}</span> : null}
          {line.text}
        </p>
      ))}
      {changed.length > EXCERPT ? <p className="m-0 px-1 text-sm opacity-60">and {changed.length - EXCERPT} more</p> : null}
    </>
  );
}

type View = { kind: "list" } | { kind: "version"; id: string } | { kind: "since"; date: Date };

export type HistoryView = View;

export function sameHistoryView(a: View, b: View) {
  if (a.kind === "version") return b.kind === "version" && a.id === b.id;
  if (a.kind === "since") return b.kind === "since" && a.date.getTime() === b.date.getTime();
  return b.kind === "list";
}

export type RestoreResult = {
  article?: HelpArticleRecord;
  translation?: { locale: string; title: string; summary: string | null; content: JSONContent; status: "draft" | "published"; outdated: boolean; updatedAt: string | Date };
};

/** Every version of an article, and what changed in each. Sits over the article it belongs to. */
export function HistoryPanel({
  workspaceSlug,
  articleId,
  articleTitle,
  locale,
  languages,
  published,
  view,
  onViewChange: setView,
  className,
  flush,
  onLocaleChange,
  onCreateLanguage,
  onRestored,
  onClose,
}: {
  workspaceSlug: string;
  articleId: string;
  articleTitle: string;
  locale: string;
  languages: HelpArticleLanguage[];
  /** Whether the text in this language is on the help center. */
  published: boolean;
  /** What is showing, held outside so the article's own rows can change it. */
  view: HistoryView;
  onViewChange: (view: HistoryView) => void;
  className?: string;
  /** Writes what is pending, so restoring keeps it in history. */
  flush: () => Promise<unknown>;
  onLocaleChange: (locale: string) => void;
  onCreateLanguage: (locale: string, from: TranslateFrom) => void;
  onRestored: (result: RestoreResult) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const panel = useRef<HTMLDivElement>(null);
  const [showChanges, setShowChanges] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const { data: versions, isError } = useHelpVersions(workspaceSlug, articleId, locale);

  // "What changed" compares the newest text with the one there was at that time.
  const since = view.kind === "since" ? view.date.getTime() : null;
  const latest = versions?.[0];
  const before =
    since === null ? undefined : (versions?.find((v) => new Date(v.updatedAt).getTime() <= since) ?? versions?.at(-1));
  // In the list, one version is picked and its changes are written under the list; the newest to start.
  const [pickedId, setPickedId] = useState<string>();
  const picked = view.kind === "list" ? (versions?.find((v) => v.id === pickedId) ?? latest) : undefined;
  const preview = useRef<HTMLDivElement>(null);
  const pick = (id: string) => {
    setPickedId(id);
    requestAnimationFrame(() => preview.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };
  const shownId = view.kind === "version" ? view.id : since !== null ? latest?.id : picked?.id;
  const { data: shown, isError: shownError } = useHelpVersion(workspaceSlug, articleId, shownId);
  const { data: base } = useHelpVersion(workspaceSlug, articleId, before && before.id !== latest?.id ? before.id : undefined);

  const index = view.kind === "version" ? (versions?.findIndex((v) => v.id === view.id) ?? -1) : -1;
  const older = index >= 0 ? versions?.[index + 1] : undefined;
  const newer = index > 0 ? versions?.[index - 1] : undefined;
  const open = (version: HelpVersionSummary) => setView({ kind: "version", id: version.id });

  // Escape goes back a step; Z and X step through versions, as they do through articles.
  const keys = useRef<(key: string) => void>(() => undefined);
  keys.current = (key) => {
    if (key === "Escape") return view.kind === "list" ? onClose() : setView({ kind: "list" });
    if (key === "z" && newer) open(newer);
    if (key === "x" && older) open(older);
  };
  useEffect(() => {
    panel.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector("[data-radix-popper-content-wrapper]")) return;
      // The article stays usable beside the panel, and its letters are not shortcuts.
      const target = event.target as HTMLElement;
      if (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      keys.current(event.key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const restore = async (versionId: string) => {
    setRestoring(true);
    try {
      await flush();
      const res = await client.help.versionRestore.$post({ slug: workspaceSlug, articleId, versionId });
      const result = (await res.json()) as RestoreResult;
      onRestored(result);
      await queryClient.invalidateQueries({ queryKey: helpVersionsKey(workspaceSlug, articleId) });
      setView({ kind: "list" });
      toast.success("Version restored");
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Couldn't restore that version");
    } finally {
      setRestoring(false);
    }
  };

  const language = helpLocale(locale);
  const direction = { lang: locale, dir: language.rtl ? ("rtl" as const) : undefined };
  const textButton = cn(
    "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
    notion.text,
    notion.hover,
  );

  const days: { label: string; rows: HelpVersionSummary[] }[] = [];
  for (const version of versions ?? []) {
    const label = dayLabel(version.updatedAt);
    const last = days.at(-1);
    if (last?.label === label) last.rows.push(version);
    else days.push({ label, rows: [version] });
  }

  const lines =
    view.kind !== "since" && shown
      ? diffVersions(shown.previous, shown.version)
      : view.kind === "since" && shown
        ? diffVersions(base?.version ?? shown.previous, shown.version)
        : null;

  return (
    <div
      ref={panel}
      role="dialog"
      data-state="open"
      aria-label="Version history"
      tabIndex={-1}
      className={cn("flex flex-col bg-background outline-none", notion.font, className)}
    >
      <div className="flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4">
        {view.kind === "list" ? (
          <>
            <BarTip label="Close" shortcut="Esc">
              <button type="button" aria-label="Close version history" onClick={onClose} className={barButtonClass}>
                <ClosePeekIcon />
              </button>
            </BarTip>
            <span className={cn("shrink-0 pl-1.5 text-sm", notion.text)}>Version history</span>
            <span className={cn("min-w-0 truncate pl-3 text-[13px]", notion.faint)}>{articleTitle || "Untitled"}</span>
            <div className="flex-1" />
            <LanguageMenu
              languages={languages}
              locale={locale}
              onOpen={onLocaleChange}
              onCreate={onCreateLanguage}
              align="end"
            >
              <button type="button" aria-label={`Language: ${language.english}`} className={textButton}>
                <LanguageFlag locale={locale} />
                {language.name}
                <CaretDownIcon className="size-3" />
              </button>
            </LanguageMenu>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setView({ kind: "list" })} className={cn(textButton, "pl-1.5")}>
              <ArrowBackIcon className="size-4" />
              All versions
            </button>
            {view.kind === "version" ? (
              <>
                <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
                <BarTip label="Newer version" shortcut="Z">
                  <button type="button" aria-label="Newer version" disabled={!newer} onClick={() => newer && open(newer)} className={barButtonClass}>
                    <UpIcon />
                  </button>
                </BarTip>
                <BarTip label="Older version" shortcut="X">
                  <button type="button" aria-label="Older version" disabled={!older} onClick={() => older && open(older)} className={barButtonClass}>
                    <DownIcon />
                  </button>
                </BarTip>
                {index >= 0 && versions ? (
                  <span className={cn("hidden truncate pl-1.5 text-[13px] tabular-nums sm:block", notion.faint)}>
                    {versions.length - index} of {versions.length}
                  </span>
                ) : null}
                <div className="flex-1" />
                <label className={cn("flex shrink-0 cursor-pointer items-center gap-2 pr-2 text-[13px]", notion.label)}>
                  {/* A phone has room for the switch alone. */}
                  <span className="max-sm:sr-only">Show changes</span>
                  <Switch size="sm" checked={showChanges} onCheckedChange={setShowChanges} aria-label="Show changes" />
                </label>
                <button
                  type="button"
                  // The newest version is the text as it stands.
                  disabled={index <= 0 || restoring}
                  onClick={() => void restore(view.id)}
                  className={textActionClass}
                >
                  {restoring ? "Restoring…" : "Restore"}
                </button>
              </>
            ) : null}
          </>
        )}
      </div>

      {/* Each view starts at its top. */}
      <div key={view.kind === "version" ? view.id : view.kind} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {isError || shownError ? (
          <p className={cn("m-0 px-11 pt-8 text-sm", notion.label)}>History couldn&apos;t load. Close it and try again.</p>
        ) : view.kind === "list" ? (
          <div className={cn("pb-16 pt-3", peekColumn)}>
            <h2 className={cn(peekTitleClass, "pt-3.5", notion.text)}>Version history</h2>
            <p className={cn("m-0 min-h-10 pt-1 pb-4 text-sm", notion.label)}>
              {!versions
                ? null
                : versions.length
                  ? "Open a version to see what changed, or bring it back."
                  : `Nothing has been written in ${language.english} yet.`}
            </p>
            <PeekDivider />
            {days.map((day) => (
              <section key={day.label} aria-label={day.label} className="pt-4">
                <h3 className={cn("m-0 pb-1 text-xs font-medium", notion.faint)}>{day.label}</h3>
                {day.rows.map((version) => (
                  <button
                    key={version.id}
                    type="button"
                    aria-pressed={version.id === picked?.id}
                    onClick={() => pick(version.id)}
                    className={cn(
                      rowClass,
                      "-mx-2.5 h-9 w-[calc(100%+20px)] gap-2.5 px-2.5",
                      version.id === picked?.id && "bg-[#37352F]/[0.055] dark:bg-white/[0.055]",
                    )}
                  >
                    <Editor version={version} />
                    <span className={cn("shrink-0 text-sm font-medium tabular-nums", notion.text)}>
                      {clock.format(new Date(version.updatedAt))}
                    </span>
                    <span className={cn("min-w-0 truncate text-sm", notion.label)}>
                      {version.editorName || "Someone"} {did(version)}
                    </span>
                    <span className="ml-auto flex shrink-0 items-center gap-3">
                      <Counts added={version.added} removed={version.removed} />
                      {published && version.id === latest?.id ? <span className={live}>Live</span> : null}
                    </span>
                  </button>
                ))}
              </section>
            ))}
            {picked ? (
              <div ref={preview} className="pt-4">
                <PeekDivider />
                <h3 className={cn("m-0 pt-4 pb-1.5 text-base font-semibold", notion.text)}>Changed {changedAt(picked.updatedAt)}</h3>
                <div {...direction} className={cn("flex flex-col items-start", notion.text)}>
                  {lines ? <Excerpt lines={lines} /> : null}
                </div>
                <div className="-mx-2 flex items-center gap-1 pt-2">
                  <button type="button" onClick={() => open(picked)} className={textActionClass}>
                    Open this version
                  </button>
                  {/* The newest version is the text as it stands. */}
                  {picked.id !== latest?.id ? (
                    <button type="button" disabled={restoring} onClick={() => void restore(picked.id)} className={textButton}>
                      {restoring ? "Restoring…" : "Restore"}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : shown ? (
          <article className={cn("pb-16 pt-6", peekColumn)}>
            {view.kind === "since" ? (
              <p className={cn("m-0 pb-3 text-[13px]", notion.faint)}>
                {base ? `What changed in ${language.english} since ${stamp(view.date)}` : `The latest change in ${language.english}`}
              </p>
            ) : null}
            <div {...direction}>
              <h2 className={cn("m-0 text-[30px] font-bold leading-9 tracking-[-0.015em] wrap-break-word", notion.text)}>
                {shown.version.title || "Untitled"}
              </h2>
            </div>
            <div className={cn("flex items-center gap-2 border-b pb-4 pt-3 text-[13px]", notion.divider, notion.faint)}>
              <Editor version={shown.version} />
              <span className={notion.text}>{shown.version.editorName || "Someone"}</span>
              <span className="truncate">
                · {stamp(shown.version.updatedAt)} · {language.english}
              </span>
            </div>
            <div {...direction} className={cn("pt-5", notion.text)}>
              {lines && (showChanges || view.kind === "since") ? (
                <Changes lines={lines} />
              ) : (
                <div className="[&_.prose]:text-base [&_.prose]:leading-[26px] [&_.prose_p]:my-1">
                  {shown.version.summary ? <p className={cn("m-0 pb-3", notion.label)}>{shown.version.summary}</p> : null}
                  <HelpArticleBody key={shown.version.id} content={shown.version.content as JSONContent} headings={[]} />
                </div>
              )}
            </div>
            {view.kind === "version" && index > 0 ? (
              <p className={cn("m-0 pt-6 text-xs", notion.faint)}>Restoring keeps your current text in history.</p>
            ) : null}
          </article>
        ) : null}
      </div>
    </div>
  );
}
