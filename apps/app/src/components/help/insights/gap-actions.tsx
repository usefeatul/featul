"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { HelpGapDraft } from "@featul/api/help/gaps";
import type { HelpSearchGap, HelpSearchGapDecision, HelpSearchGapsPayload } from "@featul/api/help/insights";
import { helpQueryTerms } from "@featul/api/help/terms";
import { Popover, PopoverContent, PopoverList, PopoverListBack, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CaretDownIcon } from "@/components/global/icons";
import { Tag } from "@/components/global/peek/blocks";
import { notion, notionChip, type NotionColor } from "@/components/requests/page/notion";
import { expectOk, useHelpTree } from "@/hooks/useHelpTree";
import { NextStep, StepRow, StepToggle } from "../notion/moments";
import { DetailProperty, Icon, blueButtonClass, chip, outlineButtonClass } from "../notion/step-parts";
import { number } from "../notion/trends";
import { editArticleHref } from "./data";

/**
 * What the team can do with a search gap (Paper "Search gap stage 2"): the Status chip and its
 * menu, pointing the search to an article, dismissing it with a reason, and an AI first draft.
 */

export type GapStatus = HelpSearchGap["status"];
export type GapReason = NonNullable<HelpSearchGapDecision["reason"]>;

export const GAP_STATUS: Record<GapStatus, { label: string; color: NotionColor; hint: string; group: string }> = {
  open: { label: "Open", color: "yellow", hint: "Listed in Search gaps", group: "open" },
  answered: { label: "Answered", color: "green", hint: "Point it to an article", group: "answered" },
  dismissed: { label: "Dismissed", color: "gray", hint: "Hide it from Search gaps", group: "dismissed" },
};

export const DISMISS_REASONS: { id: GapReason; label: string }[] = [
  { id: "off-topic", label: "Not about our product" },
  { id: "typo", label: "A typo" },
  { id: "vague", label: "Too vague" },
  { id: "spam", label: "A test or spam" },
];

export const reasonLabel = (reason: GapReason | null | undefined) => DISMISS_REASONS.find((item) => item.id === reason)?.label;

export function GapStatusChip({ status }: { status: GapStatus }) {
  return <Tag className={notionChip[GAP_STATUS[status].color].chip}>{GAP_STATUS[status].label}</Tag>;
}

export type Pointable = { id: string; title: string; slug: string; status: string; collectionName: string | null };

export type GapChange =
  | { status: "open" }
  | { status: "answered"; article: Pointable }
  | { status: "dismissed"; reason: GapReason | null };

const gapsKey = (slug: string) => ["help-insights", slug, "gaps"];

/** The change that puts a gap back the way it is now, for Undo. */
function changeOf(gap: HelpSearchGap): GapChange {
  if (gap.status === "answered" && gap.decision?.article) return { status: "answered", article: gap.decision.article };
  if (gap.status === "dismissed") return { status: "dismissed", reason: gap.decision?.reason ?? null };
  return { status: "open" };
}

const quoted = (query: string) => `“${query}”`;

/** Saves a gap's status, showing it at once and offering Undo. */
export function useGapActions(slug: string) {
  const queryClient = useQueryClient();

  const patch = (query: string, change: GapChange) =>
    queryClient.setQueryData<HelpSearchGapsPayload>(gapsKey(slug), (data) =>
      data
        ? {
            ...data,
            items: data.items.map((gap) =>
              gap.query !== query
                ? gap
                : {
                    ...gap,
                    status: change.status,
                    decision:
                      change.status === "open"
                        ? null
                        : {
                            article: change.status === "answered" ? change.article : null,
                            reason: change.status === "dismissed" ? change.reason : null,
                            by: gap.decision?.by ?? null,
                            at: new Date().toISOString(),
                          },
                  },
            ),
          }
        : data,
    );

  const save = async (query: string, change: GapChange) => {
    patch(query, change);
    try {
      const res = await client.help.searchGapSet.$post({
        slug,
        query,
        status: change.status,
        articleId: change.status === "answered" ? change.article.id : undefined,
        reason: change.status === "dismissed" ? change.reason : undefined,
      });
      await expectOk(res, "Couldn't update this search gap");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update this search gap");
    } finally {
      await queryClient.invalidateQueries({ queryKey: gapsKey(slug) });
    }
  };

  const set = async (gap: HelpSearchGap, change: GapChange) => {
    const before = changeOf(gap);
    await save(gap.query, change);
    // Five words at most; the peek already says which search and article.
    const message =
      change.status === "answered"
        ? "Searches now find this article"
        : change.status === "dismissed"
          ? "Dismissed and hidden from gaps"
          : "Search gap is open again";
    toast(message, { action: { label: "Undo", onClick: () => void save(gap.query, before) } });
  };

  return { set };
}

/** Published articles, closest to the search first, with how many of its words each has. */
export function useClosestArticles(slug: string, query: string) {
  const tree = useHelpTree(slug);
  return React.useMemo(() => {
    const terms = helpQueryTerms(query);
    const collections = new Map((tree.data?.collections ?? []).map((collection) => [collection.id, collection.name]));
    const articles = (tree.data?.articles ?? [])
      .filter((article) => article.status === "published")
      .map((article) => {
        const words = new Set(helpQueryTerms(`${article.title} ${article.summary ?? ""}`, 80));
        return {
          article: {
            id: article.id,
            title: article.title,
            slug: article.slug,
            status: article.status,
            collectionName: article.collectionId ? (collections.get(article.collectionId) ?? null) : null,
          } satisfies Pointable,
          shared: terms.filter((term) => words.has(term)).length,
          views: article.viewCount,
        };
      })
      .sort((a, b) => b.shared - a.shared || b.views - a.views);
    return { terms, articles, loading: !tree.data };
  }, [tree.data, query]);
}

/** Enough to choose from without the list scrolling inside the menu; typing finds the rest. */
const PICKER_ROWS = 6;

const DocGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    <path fill="currentColor" d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6Zm2 16H8v-2h8v2Zm0-4H8v-2h8v2Zm-3-5V3.5L18.5 9H13Z" />
  </svg>
);

/** The article picker: a search box, the closest articles, and what picking one does. */
export function ArticlePicker({
  slug,
  query,
  currentId,
  exclude,
  note,
  onPick,
}: {
  slug: string;
  query: string;
  currentId?: string;
  /** Articles that can't be picked, such as the one being edited. */
  exclude?: string[];
  /** What picking one does, when it isn't pointing a search. */
  note?: string;
  onPick: (article: Pointable) => void;
}) {
  const [text, setText] = React.useState("");
  const { terms, articles: all, loading } = useClosestArticles(slug, query);
  const articles = exclude?.length ? all.filter(({ article }) => !exclude.includes(article.id)) : all;
  const needle = text.trim().toLowerCase();
  const matching = needle ? articles.filter(({ article }) => article.title.toLowerCase().includes(needle)) : articles;
  // The article it points to now leads, so the menu opens on what's already chosen.
  const shown = [...matching.filter(({ article }) => article.id === currentId), ...matching.filter(({ article }) => article.id !== currentId)].slice(
    0,
    PICKER_ROWS,
  );
  return (
    <div className={cn("flex w-[400px] max-w-[calc(100vw-32px)] flex-col", notion.font)}>
      <label className={cn("flex h-10 items-center gap-2 border-b px-3", notion.divider)}>
        <svg viewBox="0 0 24 24" aria-hidden className={cn("size-3.5 shrink-0", notion.icon)}>
          <path
            fill="currentColor"
            d="M10 2a8 8 0 0 1 6.32 12.9l5.39 5.4-1.41 1.41-5.4-5.39A8 8 0 1 1 10 2Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"
          />
        </svg>
        <input
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search articles…"
          aria-label="Search articles"
          className={cn("min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-[#9B9A97] dark:placeholder:text-[#5F5F5F]", notion.text)}
        />
      </label>
      <p className={cn("m-0 truncate px-3 pt-2 pb-1 text-xs", notion.faint)}>{needle ? "Articles" : `Closest to ${quoted(query)}`}</p>
      {shown.length ? (
        // Full width and no inner scroll: the list shows a handful of rows, each cut to fit.
        <PopoverList className="w-full max-h-none overflow-visible px-1 pb-1 sm:max-h-none">
          {shown.map(({ article, shared }) => {
            const current = article.id === currentId;
            return (
              <PopoverListItem
                key={article.id}
                role="menuitemradio"
                aria-checked={current}
                onClick={() => onPick(article)}
                className="w-full min-w-0 gap-2 py-[7px] pr-2"
              >
                <DocGlyph className={cn("size-3.5 shrink-0", notion.icon)} />
                <span className={cn("min-w-0 flex-1 truncate text-sm", notion.text)}>{article.title}</span>
                {article.collectionName ? (
                  <span className={cn("max-w-[112px] min-w-0 shrink truncate text-xs", notion.faint)}>{article.collectionName}</span>
                ) : null}
                <span className={cn("w-[74px] shrink-0 text-right text-xs tabular-nums", current ? notion.text : notion.faint)}>
                  {current ? "✓ Pointed" : shared ? `${shared} of ${terms.length} ${terms.length === 1 ? "word" : "words"}` : ""}
                </span>
              </PopoverListItem>
            );
          })}
        </PopoverList>
      ) : (
        <p className={cn("m-0 px-3 py-2 text-sm", notion.label)}>
          {loading ? "Loading articles…" : needle ? "Nothing matches." : "No published articles yet."}
        </p>
      )}
      <p className={cn("m-0 border-t px-3 py-2.5 text-xs leading-[17px] whitespace-normal", notion.divider, notion.faint)}>
        {note ??
          (currentId
            ? "Searches for it show the article you pick from now on, in place of this one."
            : "The article you pick comes up for this search from now on, and the gap moves to Answered.")}
      </p>
    </div>
  );
}

function ReasonList({ onPick }: { onPick: (reason: GapReason | null) => void }) {
  return (
    <PopoverList>
      {DISMISS_REASONS.map((reason) => (
        <PopoverListItem key={reason.id} onClick={() => onPick(reason.id)}>
          <span className="text-sm">{reason.label}</span>
        </PopoverListItem>
      ))}
      <PopoverListItem onClick={() => onPick(null)}>
        <span className={cn("text-sm", notion.label)}>No reason</span>
      </PopoverListItem>
    </PopoverList>
  );
}

const valueClass = cn("-mx-1.5 flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5", notion.hover);

/** The Status property: one chip whose menu says what each choice does (Paper "Status B · Select"). */
export function GapStatusPicker({ slug, gap }: { slug: string; gap: HelpSearchGap }) {
  const { set } = useGapActions(slug);
  const [open, setOpen] = React.useState(false);
  const [pane, setPane] = React.useState<"menu" | "point" | "dismiss">("menu");
  const close = () => setOpen(false);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPane("menu");
      }}
    >
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Status: ${GAP_STATUS[gap.status].label}`} className={valueClass}>
          <GapStatusChip status={gap.status} />
          <CaretDownIcon className={cn("size-3", notion.faint)} />
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        {pane === "menu" ? (
          <PopoverList>
            {(Object.keys(GAP_STATUS) as GapStatus[]).map((status) => (
              <PopoverListItem
                key={status}
                role="menuitemradio"
                aria-checked={status === gap.status}
                onClick={() => {
                  if (status === "open") {
                    close();
                    if (gap.status !== "open") void set(gap, { status: "open" });
                  } else setPane(status === "answered" ? "point" : "dismiss");
                }}
                className="gap-0"
              >
                <span className="inline-flex w-[92px] shrink-0">
                  <GapStatusChip status={status} />
                </span>
                <span className={cn("pr-4 text-sm", notion.label)}>{GAP_STATUS[status].hint}</span>
                <span className={cn("ml-auto w-3 text-right text-xs", status === gap.status ? notion.text : notion.faint)}>
                  {status === gap.status ? "✓" : status === "open" ? "" : "›"}
                </span>
              </PopoverListItem>
            ))}
          </PopoverList>
        ) : (
          <div className="flex flex-col">
            <PopoverListBack onClick={() => setPane("menu")}>
              <span aria-hidden className={notion.faint}>‹</span>
              {pane === "point" ? "Point it to an article" : "Why dismiss it?"}
            </PopoverListBack>
            {pane === "point" ? (
              <ArticlePicker
                slug={slug}
                query={gap.query}
                currentId={gap.decision?.article?.id}
                onPick={(article) => {
                  close();
                  void set(gap, { status: "answered", article });
                }}
              />
            ) : (
              <ReasonList
                onPick={(reason) => {
                  close();
                  void set(gap, { status: "dismissed", reason });
                }}
              />
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** How many of the closest articles the Point row lists; Another article finds the rest. */
const POINT_ROWS = 4;

/**
 * A Next step row that opens in place with the closest articles as a page list (Paper "Card +
 * Notion"); Point here picks one, and Another article opens the search.
 */
export function PointStep({
  slug,
  gap,
  title,
  reason,
  open,
  onOpenChange,
}: {
  slug: string;
  gap: HelpSearchGap;
  title: string;
  reason: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { set } = useGapActions(slug);
  const { terms, articles, loading } = useClosestArticles(slug, gap.query);
  const [searching, setSearching] = React.useState(false);
  const currentId = gap.decision?.article?.id;
  const shown = [...articles.filter(({ article }) => article.id === currentId), ...articles.filter(({ article }) => article.id !== currentId)].slice(
    0,
    POINT_ROWS,
  );
  const pick = (article: Pointable) => {
    setSearching(false);
    onOpenChange(false);
    void set(gap, { status: "answered", article });
  };
  return (
    <StepToggle glyph="link" tone="blue" title={title} reason={reason} open={open} onOpenChange={onOpenChange}>
      <ul className="-mx-1.5 -my-1 flex list-none flex-col p-0">
        {loading ? (
          <li className={cn("flex h-8 items-center px-1.5 text-[13px]", notion.faint)}>Loading articles…</li>
        ) : shown.length === 0 ? (
          <li className={cn("flex h-8 items-center px-1.5 text-[13px]", notion.faint)}>No published articles yet.</li>
        ) : (
          shown.map(({ article, shared }) => {
            const current = article.id === currentId;
            return (
              <li key={article.id} className={cn("group flex h-8 items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.hover)}>
                <Icon name="page" />
                <span className={cn("min-w-0 truncate", notion.text)}>{article.title}</span>
                {article.collectionName ? (
                  <span className={cn("max-w-[112px] min-w-0 shrink truncate text-xs", notion.faint)}>{article.collectionName}</span>
                ) : null}
                <span className="ml-auto flex shrink-0 items-center gap-2 pl-2">
                  {current ? (
                    <span className={cn("text-xs", notion.label)}>✓ Pointed</span>
                  ) : (
                    <>
                      {shared ? (
                        <span className={cn("text-xs tabular-nums [@media(hover:hover)]:group-hover:hidden", notion.faint)}>
                          {shared} of {terms.length} {terms.length === 1 ? "word" : "words"}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => pick(article)}
                        className={cn(
                          "inline-flex h-6 cursor-pointer items-center rounded-[5px] bg-[#2383E2] px-2 text-xs font-medium text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          // Shown on hover where there is a pointer; always on touch screens.
                          "[@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:inline-flex [@media(hover:hover)]:focus-visible:inline-flex",
                        )}
                      >
                        Point here
                      </button>
                    </>
                  )}
                </span>
              </li>
            );
          })
        )}
        <li>
          <Popover open={searching} onOpenChange={setSearching}>
            <PopoverTrigger asChild>
              <button type="button" className={cn("flex h-8 w-full cursor-pointer items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.faint, notion.hover)}>
                <Icon name="search" />
                Another article…
              </button>
            </PopoverTrigger>
            <PopoverContent list align="start" sideOffset={6} className="w-fit min-w-0">
              <ArticlePicker slug={slug} query={gap.query} currentId={currentId} onPick={pick} />
            </PopoverContent>
          </Popover>
        </li>
      </ul>
      <p className={cn("m-0 -mt-1.5 text-xs leading-4", notion.faint)}>
        {currentId
          ? "Searches for it show the article you pick from now on, in place of this one."
          : "The article you pick comes up for this search from now on, and the gap moves to Answered."}
      </p>
    </StepToggle>
  );
}

/** The Dismiss row, which opens in place with an optional reason as Notion tags. */
export function DismissStep({
  slug,
  gap,
  onDone,
  open,
  onOpenChange,
}: {
  slug: string;
  gap: HelpSearchGap;
  onDone?: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { set } = useGapActions(slug);
  const [reason, setReason] = React.useState<GapReason | null>(null);
  return (
    <StepToggle glyph="dismiss" tone="gray" title="Dismiss" reason="Hide it from Search gaps" open={open} onOpenChange={onOpenChange}>
      <DetailProperty icon="tag" label="Why">
        <span role="radiogroup" aria-label="Reason" className="flex flex-wrap gap-1.5">
          {DISMISS_REASONS.map((item) => {
            const on = reason === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setReason((current) => (current === item.id ? null : item.id))}
                className={cn(
                  chip(on ? "blue" : "gray"),
                  "cursor-pointer transition-[filter] hover:brightness-95 dark:hover:brightness-125",
                  on && "ring-1 ring-[#2383E2]/50 dark:ring-[#5B97BD]/60",
                )}
              >
                {on ? "✓ " : ""}
                {item.label}
              </button>
            );
          })}
        </span>
      </DetailProperty>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            onOpenChange(false);
            onDone?.();
            void set(gap, { status: "dismissed", reason });
          }}
          className={blueButtonClass}
        >
          Dismiss
        </button>
        <button type="button" onClick={() => onOpenChange(false)} className={outlineButtonClass}>
          Cancel
        </button>
      </div>
      <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>The reason is optional, and only your team sees it.</p>
    </StepToggle>
  );
}

/** What the draft is built from, as chips. */
function sourcesOf(gap: HelpSearchGap) {
  return [
    `${number(gap.count)} ${gap.count === 1 ? "search" : "searches"}`,
    ...gap.similar.slice(0, 1).map((other) => quoted(other.query)),
    ...(gap.similar.length > 1 ? [`${gap.similar.length - 1} more similar`] : []),
    ...(gap.requests.length ? [`${gap.requests.length} ${gap.requests.length === 1 ? "request" : "requests"}`] : []),
  ];
}

/** What the Draft with AI row says it will use. */
export function draftReason(gap: HelpSearchGap) {
  const from = [
    "this search",
    gap.similar.length ? `the similar ${gap.similar.length === 1 ? "one" : "ones"}` : null,
    gap.requests.length ? `the ${gap.requests.length === 1 ? "request" : `${gap.requests.length} requests`} below` : null,
  ].filter(Boolean) as string[];
  const list = from.length > 1 ? `${from.slice(0, -1).join(", ")} and ${from[from.length - 1]}` : from[0];
  return `A first draft from ${list}`;
}

/** The Draft with AI row: opens in place with what it draws on, writes there, and shows the outline. */
export function DraftStep({
  slug,
  gap,
  open,
  onOpenChange,
}: {
  slug: string;
  gap: HelpSearchGap;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [state, setState] = React.useState<{ kind: "idle" } | { kind: "writing"; stop: AbortController } | { kind: "done"; draft: HelpGapDraft }>({
    kind: "idle",
  });

  const start = async () => {
    const stop = new AbortController();
    setState({ kind: "writing", stop });
    try {
      const res = await client.help.searchGapDraft.$post({ slug, query: gap.query }, { init: { signal: stop.signal } });
      await expectOk(res, "Couldn't write the draft");
      const draft = (await res.json()) as HelpGapDraft;
      setState({ kind: "done", draft });
      void queryClient.invalidateQueries({ queryKey: ["help-tree", slug] });
    } catch (error) {
      setState({ kind: "idle" });
      if (!stop.signal.aborted) toast.error(error instanceof Error ? error.message : "Couldn't write the draft");
    }
  };

  const done = state.kind === "done" ? state.draft : null;
  const reason = done ? "Ready to edit" : state.kind === "writing" ? "Writing the draft…" : draftReason(gap);
  return (
    <StepToggle glyph="sparkle" tone="purple" title="Draft with AI" reason={reason} open={open} onOpenChange={onOpenChange}>
      <DetailProperty icon="search" label="From">
        {sourcesOf(gap).map((source) => (
          <span key={source} className={cn(chip("gray"), "max-w-full")}>
            <span className="truncate">{source}</span>
          </span>
        ))}
      </DetailProperty>
      {done ? (
        <>
          <Link
            href={editArticleHref(slug, done.article.id)}
            className={cn("-mx-1.5 flex h-8 min-w-0 items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.text, notion.hover)}
          >
            <Icon name="page" />
            <span className={cn("truncate", notion.link)}>{done.article.title}</span>
            <span className={chip("gray")}>Draft</span>
            {done.collectionName ? <span className={cn("min-w-0 truncate text-xs", notion.faint)}>in {done.collectionName}</span> : null}
          </Link>
          {done.outline.length ? (
            <ol className="m-0 -mt-1.5 flex list-none flex-col gap-1.5 p-0">
              {done.outline.map((heading) => (
                <li key={heading} className={cn("flex items-center gap-2 text-[13px] leading-[18px]", notion.text)}>
                  <span aria-hidden className="w-4 text-center text-[#448361] dark:text-[#6C9B7D]">
                    ✓
                  </span>
                  <span className="min-w-0 truncate">{heading}</span>
                </li>
              ))}
            </ol>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={editArticleHref(slug, done.article.id)} className={blueButtonClass}>
              Open draft
            </Link>
          </div>
        </>
      ) : state.kind === "writing" ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="animate-pulse text-[13px] text-[#9A6DD7]">Writing the draft…</span>
          <button
            type="button"
            onClick={() => {
              state.stop.abort();
              setState({ kind: "idle" });
            }}
            className={outlineButtonClass}
          >
            Stop
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => void start()} className={blueButtonClass}>
              Write the draft
            </button>
          </div>
          <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>It&apos;s saved as a draft article, so nothing goes live until you publish it.</p>
        </>
      )}
    </StepToggle>
  );
}

type GapStep = "draft" | "point" | "dismiss";

/** The search gap peek's Next step card: each row opens in place, one at a time. */
export function GapNextSteps({
  slug,
  gap,
  closest,
  terms,
  pointed,
  onNext,
}: {
  slug: string;
  gap: HelpSearchGap;
  closest?: { article: Pointable; shared: number };
  terms: string[];
  pointed: Pointable | null | undefined;
  onNext?: () => void;
}) {
  const { set } = useGapActions(slug);
  const [open, setOpen] = React.useState<GapStep | null>(null);
  const toggle = (step: GapStep) => ({ open: open === step, onOpenChange: (next: boolean) => setOpen(next ? step : null) });
  const reopen = (
    <StepRow glyph="reopen" tone="gray" title="Move it back to Open" reason="List it in Search gaps again" onClick={() => void set(gap, { status: "open" })} />
  );

  return (
    <NextStep>
      {gap.status === "open" ? (
        <>
          <DraftStep slug={slug} gap={gap} {...toggle("draft")} />
          <PointStep
            slug={slug}
            gap={gap}
            title="Point to an article"
            reason={
              closest ? (
                <>
                  {closest.article.title} has {closest.shared} of its {terms.length} {terms.length === 1 ? "word" : "words"}
                </>
              ) : (
                "Pick the article that answers it"
              )
            }
            {...toggle("point")}
          />
          <DismissStep slug={slug} gap={gap} onDone={onNext} {...toggle("dismiss")} />
        </>
      ) : gap.status === "answered" && pointed ? (
        <>
          <StepRow
            glyph="doc"
            tone="green"
            title="Open the article"
            reason={pointed.collectionName ? `${pointed.title} in ${pointed.collectionName}` : pointed.title}
            href={editArticleHref(slug, pointed.id)}
          />
          <PointStep slug={slug} gap={gap} title="Point to another article" reason="Searches for it show the one you pick" {...toggle("point")} />
          {reopen}
        </>
      ) : (
        <>
          {reopen}
          <PointStep slug={slug} gap={gap} title="Point to an article" reason="Pick the article that answers it" {...toggle("point")} />
        </>
      )}
    </NextStep>
  );
}

/** How the decision reads in the timeline: who did what, and when. */
export function decisionMoment(gap: HelpSearchGap, relative: (day: string) => string) {
  const decision = gap.decision;
  if (!decision || gap.status === "open") return null;
  const when = relative(decision.at.slice(0, 10));
  const by = decision.by?.name ? ` by ${decision.by.name}` : "";
  if (gap.status === "answered" && decision.article) {
    return {
      key: "decision",
      glyph: "link" as const,
      tone: "green" as const,
      title: `Pointed to ${decision.article.title}`,
      detail: `${when}${by}. Searches for it show this article first.`,
    };
  }
  const reason = reasonLabel(decision.reason);
  return {
    key: "decision",
    glyph: "dismiss" as const,
    tone: "gray" as const,
    title: "Dismissed",
    detail: `${when}${by}${reason ? `: ${reason.toLowerCase()}` : ""}.`,
  };
}
