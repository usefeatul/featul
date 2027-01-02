"use client";

import React from "react";
import Link from "next/link";
import type { HelpAskSource } from "@featul/api/help/ask";
import { cn } from "@featul/ui/lib/utils";
import { LoaderIcon, SparklesIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { AnswerText, HelpAskDialog, useHelpAsk } from "./HelpAskDialog";
import { helpArticleHref } from "./content";

const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";
const blue = "text-[#2B6A8E] dark:text-[#9CC9E6]";
const ink = "text-[#1F4F6B] dark:text-[#CFE3F0]";
const pill = cn(
  "inline-flex h-7 min-w-0 max-w-full items-center gap-1.5 rounded-[7px] bg-background px-2.5 text-[13px] leading-[18px] transition-colors hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-background/70",
  notion.text,
);

type Saved = { answer: string; sources: HelpAskSource[] };

/** A finished answer is kept for the tab, so going back or refreshing doesn't spend another one. */
function storageKey(slug: string, query: string) {
  return `featul:help-answer:${slug}:${query.toLowerCase()}`;
}

function readSaved(slug: string, query: string): Saved | null {
  try {
    const raw = sessionStorage.getItem(storageKey(slug, query));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

/**
 * The top of the search results page (Paper "Portal · Help search results", option 2): a blue
 * card under an "Answer from the help center" folder tab, with the answer streamed in, the
 * articles it cites, and a follow-up that opens Ask AI with this answer as context.
 */
export function HelpSearchAnswer({ slug, query, className }: { slug: string; query: string; className?: string }) {
  const live = useHelpAsk(slug);
  const [saved, setSaved] = React.useState<Saved | null>(null);
  const [following, setFollowing] = React.useState(false);
  const { ask, stop } = live;

  React.useEffect(() => {
    const hit = readSaved(slug, query);
    if (hit) setSaved(hit);
    else void ask(query);
    return () => stop();
  }, [ask, query, slug, stop]);

  React.useEffect(() => {
    if (live.status !== "done" || !live.answer) return;
    try {
      sessionStorage.setItem(storageKey(slug, query), JSON.stringify({ answer: live.answer, sources: live.sources }));
    } catch {
      // Private mode or a full store: the answer just isn't kept.
    }
  }, [live.answer, live.sources, live.status, query, slug]);

  // Before the first ask starts, the card already shows it's reading, so nothing jumps in later.
  const status = saved ? "done" : live.status === "idle" ? "thinking" : live.status;
  const answer = saved?.answer ?? live.answer;
  const sources = saved?.sources ?? live.sources;
  // Once the answer cites articles, list only those, keeping their numbers.
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
  const shown = sources
    .map((source, index) => ({ source, number: index + 1 }))
    .filter(({ number }) => cited.size === 0 || cited.has(number));

  return (
    <section aria-labelledby="help-search-answer" aria-live="polite" className={cn("flex flex-col", className)}>
      <h2
        id="help-search-answer"
        className={cn("m-0 inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]", tint, blue)}
      >
        <SparklesIcon aria-hidden className="size-3.5 shrink-0" />
        Answer from the help center
      </h2>
      <div className={cn("flex flex-col gap-3 rounded-b-[10px] rounded-tr-[10px] p-4", tint)}>
        {status === "thinking" ? (
          <p className={cn("m-0 flex items-center gap-2 text-[15px] leading-6", blue)}>
            <LoaderIcon aria-hidden className="size-4" />
            Reading the help articles…
          </p>
        ) : null}

        {answer && (status === "answering" || status === "done") ? (
          <AnswerText
            text={answer}
            sources={sources}
            className={cn("text-[15px] leading-6", ink)}
            citeClassName="bg-background text-[#337EA9] hover:bg-white/70 dark:text-[#9CC9E6] dark:hover:bg-background/70"
          />
        ) : null}

        {status === "no_answer" ? (
          <p className={cn("m-0 text-[15px] leading-6", ink)}>
            The help articles don&apos;t cover this yet. Ask the team on the board below and they&apos;ll get back to you.
          </p>
        ) : null}

        {status === "error" ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className={cn("m-0 min-w-0 flex-1 text-[15px] leading-6", ink)}>{live.error || "Couldn't get an answer."}</p>
            <button type="button" onClick={() => void ask(query)} className={cn(pill, "cursor-pointer font-medium")}>
              Try again
            </button>
          </div>
        ) : null}

        {status === "done" && shown.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {shown.map(({ source, number }) => (
              <Link key={source.id} href={helpArticleHref(source.slug)} className={pill}>
                <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#337EA9] dark:text-[#9CC9E6]">{number}</span>
                <span className="truncate">{source.title}</span>
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setFollowing(true)}
              className={cn(
                "ml-auto h-7 cursor-pointer rounded-[7px] px-2 text-[13px] font-medium leading-[18px] transition-colors hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-white/[0.06]",
                blue,
              )}
            >
              Ask a follow-up
            </button>
          </div>
        ) : null}
      </div>
      {status === "done" ? (
        <p className={cn("m-0 mt-2 text-xs leading-4", notion.faint)}>AI answers can be wrong. Check the linked articles for the details.</p>
      ) : null}
      <HelpAskDialog
        slug={slug}
        open={following}
        onOpenChange={setFollowing}
        initialQuestion=""
        previous={status === "done" && answer ? { question: query, answer: answer.slice(0, 2000) } : undefined}
      />
    </section>
  );
}
