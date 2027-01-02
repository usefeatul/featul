"use client";

import React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { HelpAskSource } from "@featul/api/help/ask";
import type { HelpPassage } from "@featul/api/help/passage";
import { cn } from "@featul/ui/lib/utils";
import PeekDoor from "@/components/global/PeekDoor";
import { peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { ArrowUp, ArticleIcon, CollectIcon, ExternalLink, LikeIcon, LoaderIcon, PlusIcon, SparklesIcon } from "@/components/global/icons";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, ExpandIcon } from "@/components/requests/page/icons";
import { notion, peekBodyClass } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";
import CreatePostModal from "../CreatePostModal";
import { usePortalData } from "../PortalDataProvider";
import { barTextClass } from "../portal/PageBar";
import { AnswerText, readSavedHelpAnswer, saveHelpAnswer, useHelpAsk, type AskProps, type HelpAskPrevious } from "./HelpAskDialog";
import { closeHelpArticle, openHelpArticleInPeek, useHelpAnswerTrail } from "./articlePeek";
import { helpArticleHref, helpSearchHref } from "./content";

const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";
const blue = "text-[#2B6A8E] dark:text-[#9CC9E6]";
const ink = "text-[#1F4F6B] dark:text-[#CFE3F0]";
const grey = "bg-[#F1F1EF] dark:bg-white/[0.06]";
const tabClass = "m-0 inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]";
const cardClass = "flex flex-col gap-3 rounded-b-[10px] rounded-tr-[10px] p-4";
const softButton = cn(
  "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[7px] border border-[#E9E9E7] px-2.5 text-[13px] leading-[18px] transition-colors hover:bg-[#37352F]/[0.04] focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default dark:border-white/[0.1] dark:hover:bg-white/[0.05] [&_svg]:size-3.5",
  notion.text,
);

function isTypingElsewhere(panel: HTMLElement | null) {
  const el = document.activeElement as HTMLElement | null;
  if (!el || panel?.contains(el)) return false;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable;
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'));
}

/**
 * Ask AI on desktop (Paper "Portal · Help Ask AI side peek", option C): the question as the page
 * title, the answer in the blue folder card, whether it helped, then the sentence it came from in
 * the article and the other articles it read. Follow-ups go in the box at the bottom.
 */
export function HelpAskPeek(props: AskProps) {
  const inBrowser = useInBrowser();
  if (!inBrowser) return null;
  // Over the portal's frame, which makes room for it as it does for an idea.
  const target = document.querySelector("[data-peek-frame]") ?? document.body;
  return createPortal(<PeekDoor>{props.open ? <AskPeek {...props} /> : null}</PeekDoor>, target);
}

function AskPeek({ slug, onOpenChange, initialQuestion, previous: pagePrevious }: AskProps) {
  const { workspaceName, subdomain } = usePortalData();
  const { asked, answer, sources, shownSources, passages, status, error, busy, ask, restore, reset } = useHelpAsk(slug);
  const [draft, setDraft] = React.useState("");
  const [earlier, setEarlier] = React.useState<string | null>(pagePrevious?.question ?? null);
  const [helped, setHelped] = React.useState(false);
  const [posting, setPosting] = React.useState(false);
  const panelRef = React.useRef<HTMLElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);

  // Opening asks whatever was typed into the search box; with nothing typed, the box waits. An
  // answer already given in this tab (as on the way back from one of its articles) is shown again.
  React.useEffect(() => {
    // One side peek at a time: an article open beside the page gives way.
    closeHelpArticle();
    const saved = pagePrevious ? null : readSavedHelpAnswer(slug, initialQuestion);
    if (saved) restore(initialQuestion, saved);
    else if (initialQuestion.trim().length >= 3) void ask(initialQuestion, pagePrevious);
    else inputRef.current?.focus();
    // Asked once per opening: the peek mounts fresh each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (status === "done" && answer) saveHelpAnswer(slug, asked, { answer, sources, passages });
  }, [status, answer, asked, slug, sources, passages]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isTypingElsewhere(panelRef.current) || hasOpenLayer()) return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  /**
   * A source opens in the article peek in this one's place, with the answer kept at its foot so
   * they can step through the other sources and come back. A modified click, or no room for a
   * peek, follows the link instead.
   */
  const openSource = (source: HelpAskSource, event: React.MouseEvent) => {
    const trail = {
      question: asked,
      answer,
      sources,
      cited: shownSources.map(({ source, number }) => ({ id: source.id, slug: source.slug, title: source.title, number })),
      passages,
    };
    if (!openHelpArticleInPeek(source.slug, event)) return;
    useHelpAnswerTrail.getState().setTrail(trail);
    close();
  };

  const canSend = !busy && draft.trim().length >= 3;
  const send = () => {
    if (!canSend) return;
    // A follow-up leans on the answer just given; after an error or no answer it is asked on its own.
    const previous: HelpAskPrevious | undefined =
      status === "done" && answer ? { question: asked, answer: answer.slice(0, 2000) } : asked ? undefined : pagePrevious;
    setEarlier(previous?.question ?? null);
    setHelped(false);
    void ask(draft, previous);
    setDraft("");
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const newChat = () => {
    reset();
    setEarlier(null);
    setHelped(false);
    setDraft("");
    inputRef.current?.focus();
  };

  // The passage comes from the first article the answer cites, or the best match before it cites any.
  const quoted = shownSources.find(({ source }) => passages[source.id]);
  const related = sources.filter((source) => source.id !== quoted?.source.id);
  const answered = status === "done" && Boolean(answer);

  return (
    <aside ref={panelRef} aria-label="Ask AI" className={cn(peekBodyClass, notion.font)}>
      <div className="flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4">
        <BarTip label="Close" shortcut="Esc">
          <button type="button" aria-label="Close" onClick={close} className={barButtonClass}>
            <ClosePeekIcon />
          </button>
        </BarTip>
        {asked ? (
          <Link href={helpSearchHref(asked)} className={cn(barTextClass, "ml-0.5")}>
            <ExpandIcon />
            Open as page
          </Link>
        ) : null}
        <span aria-hidden className="mx-1.5 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
        <span className={cn("inline-flex items-center gap-1.5 text-sm leading-[18px]", notion.label)}>
          <SparklesIcon aria-hidden className="size-3.5 text-primary" />
          Ask AI
        </span>
        <div className="flex-1" />
        {asked ? (
          <button type="button" onClick={newChat} className={barTextClass}>
            New chat
          </button>
        ) : null}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div aria-live="polite" className={cn(peekColumn, "flex flex-col pb-10 pt-6")}>
          {earlier && asked ? (
            <p className={cn("m-0 mb-2 truncate text-[13px] leading-[18px]", notion.faint)}>Following up on “{earlier}”</p>
          ) : null}
          <h2 className={cn(peekTitleClass, asked ? notion.text : notion.faint)}>{asked ? asked.charAt(0).toUpperCase() + asked.slice(1) : "Ask the help center"}</h2>
          {!asked ? (
            <p className={cn("m-0 mt-2 text-[15px] leading-6", notion.label)}>
              Ask a question in your own words. The answer comes from {workspaceName}&apos;s help articles, with the passage it was found in.
            </p>
          ) : null}

          {asked ? (
            <AnswerCard
              status={status}
              answer={answer}
              sources={sources}
              error={error}
              onRetry={() => void ask(asked)}
              onPost={() => setPosting(true)}
              onCite={(source, _number, event) => openSource(source, event)}
            />
          ) : null}

          {answered ? (
            <div className="flex flex-wrap items-center gap-2 pt-3.5">
              <p className={cn("m-0 min-w-0 flex-1 text-[13px] leading-[18px]", notion.label)}>
                {helped ? "Glad it helped." : "Did this answer it?"}
              </p>
              <button
                type="button"
                aria-pressed={helped}
                onClick={() => setHelped(true)}
                className={cn(
                  softButton,
                  helped && "border-transparent bg-[#337EA9] text-white hover:bg-[#337EA9] dark:bg-[#5FA4CF] dark:text-[#10222C] dark:hover:bg-[#5FA4CF]",
                )}
              >
                <LikeIcon aria-hidden className={cn(!helped && notion.icon)} />
                Yes, thanks
              </button>
              <button type="button" onClick={() => setPosting(true)} className={softButton}>
                <CollectIcon aria-hidden className={notion.icon} />
                No, ask the team
              </button>
            </div>
          ) : null}

          {answered && quoted ? (
            <Passage number={quoted.number} source={quoted.source} passage={passages[quoted.source.id]!} onOpen={openSource} />
          ) : null}

          {answered && related.length > 0 ? (
            <section aria-label="Related articles" className="flex flex-col pt-7">
              <p className={cn("m-0 pb-1.5 text-[13px] font-medium leading-[18px]", notion.label)}>Related articles</p>
              {related.map((source) => (
                <Link
                  key={source.id}
                  href={helpArticleHref(source.slug)}
                  onClick={(event) => openSource(source, event)}
                  className={cn("-mx-2 flex h-[38px] items-center gap-2.5 rounded-md px-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring", notion.hover)}
                >
                  <ArticleIcon aria-hidden className={cn("size-4 shrink-0", notion.icon)} />
                  <span className={cn("min-w-0 flex-1 truncate text-sm leading-[18px]", notion.text)}>{source.title}</span>
                  {source.collectionName ? (
                    <span className={cn("shrink-0 text-[13px] leading-[18px]", notion.faint)}>{source.collectionName}</span>
                  ) : null}
                </Link>
              ))}
            </section>
          ) : null}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className={cn(peekColumn, "flex shrink-0 flex-col gap-2 pb-3.5 pt-3")}
      >
        <div className="flex h-[46px] items-center gap-2 rounded-full border border-[#E9E9E7] bg-white pl-4 pr-1.5 shadow-[0_1px_2px_rgba(15,15,15,0.04)] dark:border-white/[0.08] dark:bg-white/[0.05]">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={300}
            placeholder={asked || pagePrevious ? "Ask a follow-up" : "Ask a question"}
            aria-label={asked || pagePrevious ? "Ask a follow-up" : "Ask a question"}
            className={cn("min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]", notion.text)}
          />
          <BarTip label={busy ? "Answering" : "Ask"} shortcut="Enter">
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Ask"
              className={cn(
                "flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-default",
                canSend ? "bg-primary text-primary-foreground" : "bg-[#E3E2E0] text-white dark:bg-white/[0.12] dark:text-white/60",
              )}
            >
              {busy ? <LoaderIcon className="size-4" /> : <ArrowUp className="size-4" />}
            </button>
          </BarTip>
        </div>
        <p className={cn("m-0 text-center text-xs leading-4", notion.faint)}>
          Answers come from {workspaceName}&apos;s help articles and can be wrong.
        </p>
      </form>

      <CreatePostModal open={posting} onOpenChange={setPosting} workspaceSlug={subdomain} boardSlug={subdomain} initialTitle={asked} />
    </aside>
  );
}

/** The blue folder card: reading, the answer as it streams, or grey when the articles don't cover it. */
function AnswerCard({
  status,
  answer,
  sources,
  error,
  onRetry,
  onPost,
  onCite,
}: {
  status: ReturnType<typeof useHelpAsk>["status"];
  answer: string;
  sources: HelpAskSource[];
  error: string;
  onRetry: () => void;
  onPost: () => void;
  onCite: React.ComponentProps<typeof AnswerText>["onCite"];
}) {
  if (status === "no_answer") {
    return (
      <section className="flex flex-col pt-6">
        <h3 className={cn(tabClass, grey, notion.label)}>Not in the help center yet</h3>
        <div className={cn(cardClass, grey)}>
          <p className={cn("m-0 text-[15px] leading-6", notion.text)}>
            None of the help articles cover this, so there&apos;s no answer to give. The team can answer it on the board.
          </p>
          <button
            type="button"
            onClick={onPost}
            className="inline-flex h-[30px] cursor-pointer items-center gap-1.5 self-start rounded-[7px] bg-[#37352F] px-3 text-[13px] font-medium leading-[18px] text-white transition-colors hover:bg-[#2F2E2A] focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#E6E6E5] dark:text-[#191919] dark:hover:bg-white [&_svg]:size-3.5"
          >
            <PlusIcon aria-hidden />
            Post it on the board
          </button>
        </div>
        <p className={cn("m-0 mt-2.5 text-[13px] leading-[18px]", notion.faint)}>Your question is filled in for you.</p>
      </section>
    );
  }

  const reading = status === "thinking" || status === "idle" || (status === "answering" && !answer);
  return (
    <section className="flex flex-col pt-6">
      <h3 className={cn(tabClass, tint, blue)}>
        {reading ? <LoaderIcon aria-hidden className="size-3.5 shrink-0" /> : <SparklesIcon aria-hidden className="size-3.5 shrink-0" />}
        {reading ? "Reading the help articles…" : "Answer from the help center"}
      </h3>
      <div className={cn(cardClass, tint)}>
        {reading ? (
          <>
            <div aria-hidden className="flex animate-pulse flex-col gap-2.5 py-1">
              {["w-[92%]", "w-[78%]", "w-[55%]"].map((width) => (
                <div key={width} className={cn("h-2.5 rounded-full bg-[#C8DFEB] dark:bg-white/[0.1]", width)} />
              ))}
            </div>
            {sources.length > 0 ? (
              <p className={cn("m-0 text-[13px] leading-[18px]", blue)}>
                Found {sources.length} {sources.length === 1 ? "article" : "articles"}. Writing the answer.
              </p>
            ) : null}
          </>
        ) : null}

        {!reading && answer ? (
          <AnswerText
            text={answer}
            sources={sources}
            onCite={onCite}
            className={cn("text-[15px] leading-6", ink)}
            citeClassName="bg-background text-[#337EA9] hover:bg-white/70 dark:text-[#9CC9E6] dark:hover:bg-background/70"
          />
        ) : null}

        {status === "error" ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className={cn("m-0 min-w-0 flex-1 text-[15px] leading-6", ink)}>{error || "Couldn't get an answer."}</p>
            <button
              type="button"
              onClick={onRetry}
              className={cn("inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-background px-2.5 text-[13px] font-medium leading-[18px] transition-colors hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-background/70", notion.text)}
            >
              Try again
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** The sentence the answer was found in, with the text around it faded, and a way into the article. */
function Passage({
  number,
  source,
  passage,
  onOpen,
}: {
  number: number;
  source: HelpAskSource;
  passage: HelpPassage;
  onOpen: (source: HelpAskSource, event: React.MouseEvent) => void;
}) {
  return (
    <section aria-label={`From ${source.title}`} className="flex flex-col gap-2.5 pt-7">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#337EA9] dark:text-[#9CC9E6]">{number}</span>
        <p className={cn("m-0 min-w-0 flex-1 truncate text-[13px] font-medium leading-[18px]", notion.label)}>From {source.title}</p>
        <Link
          href={helpArticleHref(source.slug)}
          onClick={(event) => onOpen(source, event)}
          className={cn("inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-md px-2 text-xs leading-4 transition-colors focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3", grey, notion.text, "hover:bg-[#E9E9E7] dark:hover:bg-white/[0.09]")}
        >
          <ExternalLink aria-hidden className={notion.icon} />
          Open article
        </Link>
      </div>
      <blockquote className="m-0 flex gap-3.5 py-1">
        <span aria-hidden className="w-[3px] shrink-0 rounded-full bg-[#337EA9] dark:bg-[#5FA4CF]" />
        <p className={cn("m-0 text-[15px] leading-6", notion.text)}>
          {passage.before ? <span className={notion.faint}>{passage.before} </span> : null}
          {passage.quote}
          {passage.after ? <span className={notion.faint}> {passage.after}</span> : null}
        </p>
      </blockquote>
    </section>
  );
}
