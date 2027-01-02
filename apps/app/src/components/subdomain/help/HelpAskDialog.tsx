"use client";

import { BarTip } from "@/components/requests/page/RequestBar";
import React from "react";
import Link from "next/link";
import { Drawer } from "vaul";
import type { HelpAskEvent, HelpAskSource } from "@featul/api/help/ask";
import type { HelpPassage } from "@featul/api/help/passage";
import { cn } from "@featul/ui/lib/utils";
import { ArrowUp, ChevronRightIcon, LoaderIcon, SparklesIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { usePhone, useVisibleHeight } from "../CreatePostPage";
import { HelpAskButton } from "./HelpAskButton";
import { HelpAskPeek } from "./HelpAskPeek";
import { helpArticleHref } from "./content";

export type HelpAskStatus = "idle" | "thinking" | "answering" | "done" | "no_answer" | "error";

/** Reads `data:` frames from the Ask AI stream until it ends. */
async function readEvents(res: Response, onEvent: (event: HelpAskEvent) => void) {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("Empty response");
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");
      for (const line of frame.split("\n")) {
        if (line.startsWith("data:")) onEvent(JSON.parse(line.slice(5).trim()) as HelpAskEvent);
      }
    }
  }
}

export type HelpAskPrevious = { question: string; answer: string };

export type SavedHelpAnswer = { answer: string; sources: HelpAskSource[]; passages?: Record<string, HelpPassage> };

/** A finished answer is kept for the tab, so going back, refreshing or opening it as a page doesn't spend another one. */
function savedAnswerKey(slug: string, query: string) {
  return `featul:help-answer:${slug}:${query.trim().toLowerCase()}`;
}

export function readSavedHelpAnswer(slug: string, query: string): SavedHelpAnswer | null {
  try {
    const raw = sessionStorage.getItem(savedAnswerKey(slug, query));
    return raw ? (JSON.parse(raw) as SavedHelpAnswer) : null;
  } catch {
    return null;
  }
}

export function saveHelpAnswer(slug: string, query: string, saved: SavedHelpAnswer) {
  try {
    sessionStorage.setItem(savedAnswerKey(slug, query), JSON.stringify(saved));
  } catch {
    // Private mode or a full store: the answer just isn't kept.
  }
}

/** One Ask AI exchange: asks, streams the answer in, and keeps the articles it used. */
export function useHelpAsk(slug: string) {
  const [asked, setAsked] = React.useState("");
  const [answer, setAnswer] = React.useState("");
  const [sources, setSources] = React.useState<HelpAskSource[]>([]);
  const [passages, setPassages] = React.useState<Record<string, HelpPassage>>({});
  const [status, setStatus] = React.useState<HelpAskStatus>("idle");
  const [error, setError] = React.useState("");
  const abortRef = React.useRef<AbortController | null>(null);

  const ask = React.useCallback(
    async (text: string, previous?: HelpAskPrevious) => {
      const q = text.trim();
      if (q.length < 3) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setAsked(q);
      setAnswer("");
      setSources([]);
      setPassages({});
      setError("");
      setStatus("thinking");
      try {
        const res = await fetch("/api/help/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, question: q, previous }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          throw new Error(body?.message || "Couldn't get an answer");
        }
        await readEvents(res, (event) => {
          if (event.type === "sources") setSources(event.articles);
          else if (event.type === "passages") setPassages(event.passages);
          else if (event.type === "delta") {
            setStatus("answering");
            setAnswer((prev) => prev + event.text);
          } else if (event.type === "done") setStatus("done");
          else if (event.type === "no_answer") setStatus("no_answer");
          else if (event.type === "error") {
            setError(event.message);
            setStatus("error");
          }
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Couldn't get an answer");
        setStatus("error");
      }
    },
    [slug],
  );

  /** Shows an answer kept from earlier in the tab, without asking again. */
  const restore = React.useCallback((question: string, saved: SavedHelpAnswer) => {
    abortRef.current?.abort();
    setAsked(question.trim());
    setAnswer(saved.answer);
    setSources(saved.sources);
    setPassages(saved.passages ?? {});
    setError("");
    setStatus("done");
  }, []);

  const stop = React.useCallback(() => abortRef.current?.abort(), []);
  /** Back to no question at all, as "New chat" does. */
  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    setAsked("");
    setAnswer("");
    setSources([]);
    setPassages({});
    setError("");
    setStatus("idle");
  }, []);
  const busy = status === "thinking" || status === "answering";
  // Once the answer cites articles, list only those, keeping their citation numbers.
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
  const shownSources = sources
    .map((source, index) => ({ source, number: index + 1 }))
    .filter(({ number }) => cited.size === 0 || cited.has(number));

  return { asked, answer, sources, shownSources, passages, status, error, busy, ask, restore, stop, reset };
}

export type AskProps = {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuestion: string;
  /** An answer already shown on the page, so the first question here is a follow-up to it. */
  previous?: HelpAskPrevious;
};

/** Ask AI: a grounded answer from the help articles, in the side peek. Phones get a full-page answer. */
export function HelpAskDialog(props: AskProps) {
  return usePhone() ? <HelpAskSheet {...props} /> : <HelpAskPeek {...props} />;
}

/** Phones: the answer as a full page, its articles under it, and a follow-up box above the keyboard. */
function HelpAskSheet({ slug, open, onOpenChange, initialQuestion, previous: pagePrevious }: AskProps) {
  const [followUp, setFollowUp] = React.useState("");
  const { asked, answer, sources, shownSources, status, error, busy, ask, stop } = useHelpAsk(slug);
  const height = useVisibleHeight(open);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) {
      stop();
      return;
    }
    setFollowUp("");
    void ask(initialQuestion);
  }, [open, initialQuestion, ask, stop]);

  const close = () => onOpenChange(false);
  const canSend = !busy && followUp.trim().length >= 3;
  const send = () => {
    if (!canSend) return;
    // A follow-up leans on the answer just given; after an error or no answer it is asked on its own.
    const previous = status === "done" && answer ? { question: asked, answer: answer.slice(0, 2000) } : asked ? undefined : pagePrevious;
    void ask(followUp, previous);
    setFollowUp("");
    inputRef.current?.blur();
    scrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} handleOnly repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content
          aria-describedby={undefined}
          style={height ? { height } : undefined}
          className={cn("fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-background outline-none", notion.font)}
        >
          <div className="flex shrink-0 items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-2">
            <SparklesIcon aria-hidden className="size-4 shrink-0 text-primary" />
            <Drawer.Title className={cn("m-0 flex-1 text-base font-semibold leading-[22px]", notion.text)}>Ask AI</Drawer.Title>
            <button
              type="button"
              onClick={close}
              className={cn("-mr-2 h-9 cursor-pointer rounded-md px-2 text-base font-medium focus-visible:outline-2 focus-visible:outline-ring", notion.label)}
            >
              Done
            </button>
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-8">
            {asked ? (
              <div aria-live="polite" className="space-y-4">
                <h2 className={cn("text-[22px] font-bold leading-7 tracking-[-0.01em]", notion.text)}>{asked}</h2>

                {status === "thinking" ? (
                  <p className={cn("flex items-center gap-2 text-[15px]", notion.label)}>
                    <LoaderIcon className="size-4" />
                    Reading the help articles…
                  </p>
                ) : null}

                {answer ? (
                  <div className="[&>div]:text-base [&>div]:leading-[25px]">
                    <AnswerText text={answer} sources={sources} onNavigate={close} />
                  </div>
                ) : null}

                {status === "no_answer" ? (
                  <div className="rounded-xl bg-[#F7F7F5] p-4 text-[15px] dark:bg-white/[0.05]">
                    <p className={cn("m-0 font-medium", notion.text)}>The help articles don&apos;t cover this yet.</p>
                    <p className={cn("m-0 mt-1", notion.label)}>Ask the team on the board and they&apos;ll get back to you.</p>
                    <HelpAskButton className="mt-3" />
                  </div>
                ) : null}

                {status === "error" ? <p className="text-[15px] text-destructive">{error}</p> : null}

                {sources.length > 0 && (status === "done" || status === "answering") ? (
                  <section aria-label="Sources" className="pt-1">
                    <p className={cn("m-0 mb-1.5 text-[13px] font-medium leading-[17px]", notion.label)}>
                      From {shownSources.length} {shownSources.length === 1 ? "article" : "articles"}
                    </p>
                    <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
                      {shownSources.map(({ source, number }) => (
                        <li key={source.id}>
                          <Link
                            href={helpArticleHref(source.slug)}
                            onClick={close}
                            className="flex min-h-[46px] items-center gap-2.5 rounded-[10px] bg-[#F7F7F5] px-3 py-2 transition-colors active:bg-[#F1F1EF] focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/[0.05] dark:active:bg-white/[0.08]"
                          >
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-background text-[11px] font-semibold tabular-nums text-muted-foreground">
                              {number}
                            </span>
                            <span className={cn("min-w-0 flex-1 text-[15px] font-medium leading-5", notion.text)}>{source.title}</span>
                            <ChevronRightIcon aria-hidden className={cn("size-4 shrink-0", notion.faint)} />
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}

                {status === "done" ? (
                  <p className={cn("text-xs", notion.faint)}>AI answers can be wrong. Check the linked articles for the details.</p>
                ) : null}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="shrink-0 border-t border-[#37352F]/[0.06] px-3 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)] dark:border-white/[0.06]"
          >
            <div className="flex h-[46px] items-center gap-2 rounded-full bg-[#F1F1EF] pr-1.5 pl-4 dark:bg-white/[0.06]">
              <input
                ref={inputRef}
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                maxLength={300}
                enterKeyHint="send"
                placeholder={asked || pagePrevious ? "Ask a follow-up" : "Ask a question"}
                aria-label={asked || pagePrevious ? "Ask a follow-up" : "Ask a question"}
                className={cn("min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]", notion.text)}
              />
              <BarTip label="Send">
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label="Ask"
                  className={cn(
                    "flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-default",
                    canSend ? "bg-primary text-primary-foreground" : "bg-[#D9D8D4] text-white dark:bg-white/[0.12] dark:text-white/60",
                  )}
                >
                  {busy ? <LoaderIcon className="size-4" /> : <ArrowUp className="size-4" />}
                </button>
              </BarTip>
            </div>
          </form>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

type CiteProps = {
  sources: HelpAskSource[];
  onNavigate?: () => void;
  /** A citation was clicked; call `preventDefault` on the event to keep the page where it is. */
  onCite?: (source: HelpAskSource, number: number, event: React.MouseEvent) => void;
  /** Replaces the default citation chip colours. */
  citeClassName?: string;
  /** One citation picked out: its chip takes `activeCiteClassName`, the sentence it closes `activeTextClassName`. */
  activeNumber?: number;
  activeCiteClassName?: string;
  activeTextClassName?: string;
};

/** Plain-text answer: paragraphs, `- ` and `1.` lists, and [n] citations linked to sources. */
export function AnswerText({
  text,
  className,
  ...cite
}: CiteProps & {
  text: string;
  /** Replaces the default type size and colour, for answers shown on a tinted card. */
  className?: string;
}) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className={cn("space-y-3", className ?? "text-[15px] leading-relaxed text-foreground sm:text-sm")}>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((line) => line.trim());
        const bullet = lines.every((line) => /^\s*[-*•]\s+/.test(line));
        const numbered = lines.every((line) => /^\s*\d+[.)]\s+/.test(line));
        if (bullet || numbered) {
          const Tag = numbered ? "ol" : "ul";
          return (
            <Tag key={i} className={cn("space-y-1 pl-5", numbered ? "list-decimal" : "list-disc")}>
              {lines.map((line, j) => (
                <li key={j}>
                  <Cited text={line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")} {...cite} />
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={i}>
            <Cited text={lines.join(" ")} {...cite} />
          </p>
        );
      })}
    </div>
  );
}

const citation = /^\[(\d+)\]$/;

/** Whether the citations straight after `parts[index]` include that number. */
function closesWith(parts: string[], index: number, number: number) {
  for (let j = index + 1; j < parts.length; j++) {
    const match = citation.exec(parts[j]!);
    if (match) {
      if (Number(match[1]) === number) return true;
    } else if (parts[j]!.trim()) return false;
  }
  return false;
}

function Cited({
  text,
  sources,
  onNavigate,
  onCite,
  citeClassName,
  activeNumber,
  activeCiteClassName,
  activeTextClassName,
}: CiteProps & { text: string }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <>
      {parts.map((part, i) => {
        const match = citation.exec(part);
        if (!match) {
          if (activeNumber == null || !activeTextClassName || !closesWith(parts, i, activeNumber)) {
            return <React.Fragment key={i}>{part}</React.Fragment>;
          }
          // Only the last sentence before the citation is what it backs up.
          const [, head = "", sentence = part] = /^([\s\S]*[.!?:]\s+)?([\s\S]*)$/.exec(part) ?? [];
          return (
            <React.Fragment key={i}>
              {head}
              <span className={activeTextClassName}>{sentence}</span>
            </React.Fragment>
          );
        }
        const number = Number(match[1]);
        const source = sources[number - 1];
        if (!source) return null;
        const active = number === activeNumber;
        return (
          <Link
            key={i}
            href={helpArticleHref(source.slug)}
            title={source.title}
            aria-current={active ? "page" : undefined}
            onClick={(event) => {
              onCite?.(source, number, event);
              onNavigate?.();
            }}
            className={cn(
              "mx-0.5 inline-flex size-4 -translate-y-px items-center justify-center rounded align-middle text-[10px] font-medium tabular-nums",
              (active && activeCiteClassName) || citeClassName || "bg-primary/10 text-primary hover:bg-primary/20",
            )}
          >
            {match[1]}
          </Link>
        );
      })}
    </>
  );
}
