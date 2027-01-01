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
import { IconTile, StepBody, stepButtonClass } from "../notion/moments";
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

type Pointable = { id: string; title: string; slug: string; status: string; collectionName: string | null };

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
  onPick,
}: {
  slug: string;
  query: string;
  currentId?: string;
  onPick: (article: Pointable) => void;
}) {
  const [text, setText] = React.useState("");
  const { terms, articles, loading } = useClosestArticles(slug, query);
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
        {currentId
          ? "Searches for it show the article you pick from now on, in place of this one."
          : "The article you pick comes up for this search from now on, and the gap moves to Answered."}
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

/** A Next step row that opens the article picker under it. */
export function PointStep({
  slug,
  gap,
  title,
  reason,
}: {
  slug: string;
  gap: HelpSearchGap;
  title: string;
  reason: React.ReactNode;
}) {
  const { set } = useGapActions(slug);
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(stepButtonClass, open && "bg-[#37352F]/[0.035] dark:bg-white/[0.035]")}>
          <StepBody glyph="link" tone="blue" title={title} reason={reason} />
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" sideOffset={6} className="w-fit min-w-0">
        <ArticlePicker
          slug={slug}
          query={gap.query}
          currentId={gap.decision?.article?.id}
          onPick={(article) => {
            setOpen(false);
            void set(gap, { status: "answered", article });
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

const pillClass = (on: boolean) =>
  cn(
    "inline-flex h-7 cursor-pointer items-center rounded-full border px-3 text-[13px] transition-colors",
    on
      ? "border-[#2383E2]/50 bg-[#2383E2]/[0.08] text-[#2383E2] dark:border-[#5B97BD]/60 dark:bg-[#5B97BD]/[0.14] dark:text-[#C2DDF0]"
      : cn("border-[#37352F]/[0.12] dark:border-white/[0.12]", notion.text, notion.hover),
  );

const solidButtonClass =
  "inline-flex h-7 cursor-pointer items-center rounded-[6px] bg-[#37352F] px-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#2F2E29] disabled:cursor-default disabled:opacity-60 dark:bg-[#E6E6E5] dark:text-[#191919] dark:hover:bg-white";
const quietButtonClass = cn("inline-flex h-7 cursor-pointer items-center rounded-[6px] px-2.5 text-[13px]", notion.label, notion.hover);

/** The Dismiss row, which opens in place with an optional reason (Paper "5 · Dismiss"). */
export function DismissStep({ slug, gap, onDone }: { slug: string; gap: HelpSearchGap; onDone?: () => void }) {
  const { set } = useGapActions(slug);
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState<GapReason | null>(null);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={stepButtonClass}>
        <StepBody glyph="dismiss" tone="gray" title="Dismiss" reason="Hide it from Search gaps" />
      </button>
    );
  }
  return (
    <div className="flex gap-3 px-3.5 py-3">
      <IconTile glyph="dismiss" tone="gray" size="md" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="flex flex-col gap-px">
          <span className={cn("truncate text-sm leading-[18px] font-medium", notion.text)}>Dismiss {quoted(gap.query)}</span>
          <span className={cn("text-[13px] leading-[18px]", notion.label)}>Why? Optional, and only your team sees it</span>
        </span>
        <div role="radiogroup" aria-label="Reason" className="flex flex-wrap gap-1.5">
          {DISMISS_REASONS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={reason === item.id}
              onClick={() => setReason((current) => (current === item.id ? null : item.id))}
              className={pillClass(reason === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDone?.();
              void set(gap, { status: "dismissed", reason });
            }}
            className={solidButtonClass}
          >
            Dismiss
          </button>
          <button type="button" onClick={() => setOpen(false)} className={quietButtonClass}>
            Cancel
          </button>
        </div>
      </div>
    </div>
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

/** The Draft with AI row, which becomes the drafting card (Paper "6 · Draft with AI"). */
export function DraftStep({ slug, gap }: { slug: string; gap: HelpSearchGap }) {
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

  if (state.kind === "idle") {
    return (
      <button type="button" onClick={() => void start()} className={stepButtonClass}>
        <StepBody glyph="sparkle" tone="purple" title="Draft with AI" reason={draftReason(gap)} />
      </button>
    );
  }

  const done = state.kind === "done" ? state.draft : null;
  return (
    <div className="flex flex-col">
      <div className="flex gap-3 px-3.5 pt-3 pb-3">
        <IconTile glyph="sparkle" tone="purple" size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <span className="flex flex-col gap-px">
            <span className={cn("truncate text-sm leading-[18px] font-medium", notion.text)}>{done ? done.article.title : "Writing a first draft"}</span>
            <span className={cn("text-[13px] leading-[18px]", done ? notion.label : "animate-pulse text-[#9A6DD7]")}>
              {done ? "Ready to edit" : "Writing the draft…"}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={cn("pr-0.5 text-[13px]", notion.faint)}>From</span>
            {sourcesOf(gap).map((source) => (
              <Tag key={source} className={cn("text-[13px]", notionChip.gray.chip)}>
                {source}
              </Tag>
            ))}
          </span>
          {done?.outline.length ? (
            <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
              {done.outline.map((heading) => (
                <li key={heading} className={cn("flex items-center gap-2 text-[13px] leading-[18px]", notion.text)}>
                  <span aria-hidden className="w-3 text-[#448361] dark:text-[#6C9B7D]">
                    ✓
                  </span>
                  <span className="min-w-0 truncate">{heading}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </div>
      <div className={cn("flex items-center gap-1.5 border-t px-3.5 py-2.5", "border-[#37352F]/[0.06] dark:border-white/[0.06]")}>
        {done ? (
          <>
            <Link href={editArticleHref(slug, done.article.id)} className={solidButtonClass}>
              Open draft
            </Link>
            <span className={cn("ml-auto truncate pl-3 text-xs", notion.faint)}>
              Saved as a draft{done.collectionName ? ` in ${done.collectionName}` : ""}
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (state.kind === "writing") state.stop.abort();
              setState({ kind: "idle" });
            }}
            className={quietButtonClass}
          >
            Stop
          </button>
        )}
      </div>
    </div>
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
