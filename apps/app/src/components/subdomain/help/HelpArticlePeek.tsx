"use client";

import React, { Suspense } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { JSONContent } from "@tiptap/core";
import { client } from "@featul/api/client";
import { helpLocale, type HelpLocale } from "@featul/api/help/locales";
import type { HelpArticleLink as ArticleLinkData } from "@featul/api/help/queries";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { floatingCardClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import PeekDoor from "@/components/global/PeekDoor";
import { ArticleIcon, CaretDownIcon, DocsIcon, ShareIcon, SparklesIcon } from "@/components/global/icons";
import { PeekDivider, peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { PeekState } from "@/components/global/peek/PeekState";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { CalendarPropIcon, ClosePeekIcon, DotsIcon, DownIcon, ExpandIcon, LinkPropIcon, PersonPropIcon, UpIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip, peekBodyClass } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";
import { Step, barTextClass } from "../portal/PageBar";
import { copyPostLink, sharePostLink } from "../request/actions/RequestShareAction";
import { HelpAnswerPill } from "./HelpAnswerPill";
import { HelpArticleBody } from "./HelpArticleBody";
import { HelpAskDialog } from "./HelpAskDialog";
import { HelpCopyPage } from "./HelpCopyPage";
import { HelpFeedback } from "./HelpFeedback";
import { HelpFlag } from "./HelpFlags";
import { HelpLanguageRow } from "./HelpLanguageMenu";
import { HelpAuthors, HelpProp } from "./HelpProps";
import { useHelpAnswerTrail, useHelpArticlePeek, type HelpAnswerTrail } from "./articlePeek";
import { extractHeadings, helpArticleHref, helpArticleMarkdownHref, helpCollectionHref, helpIconColor, readingMinutes, type HelpHeading } from "./content";

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable));
}

/** Something layered over the peek, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(document.querySelector('[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]'));
}

const divider = <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-[#E9E9E7] dark:bg-white/[0.09]" />;

/**
 * Every help page's side peek for articles (Paper "Portal · Help article side peek · merged"),
 * opened from the rows of the home, a collection and search, and from Ask AI's sources. It
 * also holds the Ask AI peek that "Back to the answer" reopens.
 */
export function HelpArticlePeekHost({ slug }: { slug: string }) {
  // Help pages are prerendered, where the address's query isn't known yet.
  return (
    <Suspense fallback={null}>
      <Host workspaceSlug={slug} />
    </Suspense>
  );
}

function Host({ workspaceSlug }: { workspaceSlug: string }) {
  const inBrowser = useInBrowser();
  const { slug, locale, open, close } = useHelpArticlePeek();
  const reopen = useHelpAnswerTrail((state) => state.reopen);
  const setReopen = useHelpAnswerTrail((state) => state.setReopen);
  if (!inBrowser) return null;
  // Over the portal's frame, which makes room for it as it does for an idea.
  const target = document.querySelector("[data-peek-frame]") ?? document.body;

  return (
    <>
      {createPortal(
        <PeekDoor>
          {slug ? (
            <>
              <ArticlePeek key={slug} workspaceSlug={workspaceSlug} slug={slug} locale={locale} onOpen={open} onClose={close} />
              {/* Outside the article, so it stays put (and keeps its state) while stepping through sources. */}
              <AnswerPill slug={slug} onOpen={open} onClose={close} />
            </>
          ) : null}
        </PeekDoor>,
        target,
      )}
      {reopen !== null ? (
        <HelpAskDialog slug={workspaceSlug} open onOpenChange={(next) => !next && setReopen(null)} initialQuestion={reopen} />
      ) : null}
    </>
  );
}

/** The answer the article was opened from, when it was. */
function AnswerPill({ slug, onOpen, onClose }: { slug: string; onOpen: (slug: string) => void; onClose: () => void }) {
  const trail = useHelpAnswerTrail((state) => state.trail);
  if (!trail) return null;
  const currentId = trail.cited.find((c) => c.slug === slug)?.id ?? trail.sources.find((s) => s.slug === slug)?.id ?? "";
  return <HelpAnswerPill trail={trail} currentId={currentId} onOpen={(next) => onOpen(next)} onClose={onClose} />;
}

function ArticlePeek({
  workspaceSlug,
  slug,
  locale,
  onOpen,
  onClose,
}: {
  workspaceSlug: string;
  slug: string;
  locale: string;
  onOpen: (slug: string, locale?: string) => void;
  onClose: () => void;
}) {
  const trail = useHelpAnswerTrail((state) => state.trail);
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["portal-help-article", workspaceSlug, slug, locale],
    queryFn: async () => {
      const res = await client.help.article.$get({ slug: workspaceSlug, article: slug, locale: locale as HelpLocale });
      if (!res.ok) throw new Error("Couldn't load the article");
      const { data } = await res.json();
      return data;
    },
    staleTime: 60_000,
    // Switching language keeps the article on screen until the translation arrives.
    placeholderData: (previous) => previous,
  });

  const article = data?.article;
  const siblings = data?.siblings ?? [];
  const index = article ? siblings.findIndex((s) => s.id === article.id) : -1;
  const prev = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  // From an answer, the pill steps through its sources instead.
  const stepping = !trail && siblings.length > 1 && index >= 0;

  const keys = React.useRef({ prev, next, stepping, onOpen, onClose });
  keys.current = { prev, next, stepping, onOpen, onClose };
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping() || hasOpenLayer()) return;
      const { prev, next, stepping, onOpen, onClose } = keys.current;
      if (event.key === "Escape") onClose();
      else if (stepping && event.key === "z" && prev) onOpen(prev.slug);
      else if (stepping && event.key === "x" && next) onOpen(next.slug);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const address = article ? (article.addresses[article.locale] ?? article.slug) : slug;
  const href = helpArticleHref(address, article?.locale ?? locale);

  return (
    <aside aria-label="Article" className={cn(peekBodyClass, notion.font, "relative")}>
      <div className="flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4">
        <BarTip label="Close" shortcut="Esc">
          <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
            <ClosePeekIcon />
          </button>
        </BarTip>
        <Link href={href} className={cn(barTextClass, "ml-0.5")}>
          <ExpandIcon />
          Open as page
        </Link>
        {stepping ? (
          <>
            {divider}
            <Step step={{ onClick: prev ? () => onOpen(prev.slug) : undefined }} label="Previous article" shortcut="Z">
              <UpIcon />
            </Step>
            <Step step={{ onClick: next ? () => onOpen(next.slug) : undefined }} label="Next article" shortcut="X">
              <DownIcon />
            </Step>
            <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>
              {index + 1} of {siblings.length}
            </span>
          </>
        ) : null}
        <div className="flex-1" />
        {article && article.locales.length > 1 ? (
          <LanguageButton locale={article.locale} locales={article.locales} onPick={(code) => onOpen(slug, code)} />
        ) : null}
        {article ? (
          <>
            <HelpCopyPage markdownHref={helpArticleMarkdownHref(address, article.locale)} className="ml-1 h-7 [&_button]:h-7" />
            <MoreMenu href={href} title={article.title} />
          </>
        ) : null}
      </div>

      {data && article ? (
        <ArticleBody
          workspaceSlug={workspaceSlug}
          data={data}
          trail={trail}
          onOpen={onOpen}
        />
      ) : isPending ? (
        <PeekSkeleton />
      ) : (
        <PeekState kind="article" reason={isError ? "error" : "gone"} onRetry={() => void refetch()} retrying={isFetching} onClose={onClose} />
      )}

    </aside>
  );
}

type ArticleData = NonNullable<Awaited<ReturnType<Awaited<ReturnType<typeof client.help.article.$get>>["json"]>>["data"]>;

function ArticleBody({
  workspaceSlug,
  data,
  trail,
  onOpen,
}: {
  workspaceSlug: string;
  data: ArticleData;
  trail: HelpAnswerTrail | null;
  onOpen: (slug: string) => void;
}) {
  const { article, collection, siblings, previous, next } = data;
  const content = article.content as JSONContent;
  const headings = React.useMemo(() => extractHeadings(content), [content]);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const language = { lang: article.locale, dir: helpLocale(article.locale)?.rtl ? ("rtl" as const) : undefined };
  const updatedAt = article.updatedAt ? new Date(article.updatedAt) : null;
  const updated = updatedAt && !Number.isNaN(updatedAt.getTime()) ? longDate.format(updatedAt) : null;
  const minutes = readingMinutes(content);
  const cited = trail?.cited.find((c) => c.id === article.id);
  const passage = trail?.passages[article.id];
  const quotedSection = useQuotedPassage(scrollRef, passage?.quote, content);
  const more = siblings.filter((s) => s.id !== article.id).slice(0, 5);

  return (
    <>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <article className={cn(peekColumn, "flex flex-col pt-6", trail ? "pb-44" : "pb-16")}>
          <h2 {...language} className={cn(peekTitleClass, notion.text)}>
            {article.title}
          </h2>

          <dl aria-label="Properties" className="m-0 mt-5 flex flex-col">
            {collection ? (
              <HelpProp icon={<DocsIcon />} label="Collection">
                <Link
                  href={helpCollectionHref(collection.slug)}
                  className={cn(
                    "inline-flex h-[22px] max-w-full items-center rounded-[4px] px-[7px] text-[13px] leading-4 transition-opacity hover:opacity-80",
                    notionChip[helpIconColor(collection.icon)].chip,
                  )}
                >
                  <span className="truncate">{collection.name}</span>
                </Link>
              </HelpProp>
            ) : null}
            <HelpProp icon={<CalendarPropIcon />} label="Updated">
              {[updated, `${minutes} min read`].filter(Boolean).join(" · ")}
            </HelpProp>
            {article.authors.length > 0 ? (
              <HelpProp icon={<PersonPropIcon />} label="Written by">
                <HelpAuthors authors={article.authors} />
              </HelpProp>
            ) : null}
            {trail && cited ? (
              <HelpProp icon={<SparklesIcon />} label="Quoted in">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-[#E3F0F6] text-[10px] font-semibold tabular-nums text-[#337EA9] dark:bg-[#1B3340] dark:text-[#9CC9E6]">
                    {cited.number}
                  </span>
                  <span className="truncate">{trail.question}</span>
                </span>
              </HelpProp>
            ) : null}
          </dl>

          <PeekDivider className="mb-6 mt-4" />
          <div {...language}>
            {article.summary ? <p className={cn("m-0 mb-5 text-base leading-[26px]", notion.text)}>{article.summary}</p> : null}
            <HelpArticleBody content={content} headings={headings} />
          </div>

          {more.length > 0 ? (
            <section aria-label={`More in ${collection?.name ?? "this help center"}`} className="mt-12 flex flex-col">
              <p className={cn("m-0 pb-1.5 text-[13px] font-medium leading-[18px]", notion.label)}>
                More in {collection?.name ?? "this help center"}
              </p>
              {more.map((s) => (
                <PeekArticleRow key={s.id} article={s} onOpen={onOpen} />
              ))}
            </section>
          ) : null}

          <HelpFeedback slug={workspaceSlug} articleId={article.id} className={more.length > 0 ? "mt-8" : "mt-12"} />

          {previous || next ? (
            <nav aria-label="Previous and next" className="mt-3.5 grid gap-2 sm:grid-cols-2">
              {previous ? <StepBlock article={previous} direction="previous" onOpen={onOpen} /> : null}
              {next ? <StepBlock article={next} direction="next" onOpen={onOpen} /> : null}
            </nav>
          ) : null}
        </article>
      </div>
      {headings.length >= 2 ? <Outline headings={headings} scrollRef={scrollRef} quotedSection={quotedSection} /> : null}
    </>
  );
}

/** An article row that opens in this same peek; a modified click still opens a tab. */
function PeekArticleRow({ article, onOpen }: { article: ArticleLinkData; onOpen: (slug: string) => void }) {
  return (
    <Link
      href={helpArticleHref(article.slug)}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onOpen(article.slug);
      }}
      className={cn("-mx-2 flex h-[38px] items-center gap-2.5 rounded-md px-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring", notion.hover)}
    >
      <ArticleIcon aria-hidden className={cn("size-4 shrink-0", notion.icon)} />
      <span className={cn("min-w-0 flex-1 truncate text-sm leading-[18px]", notion.text)}>{article.title}</span>
    </Link>
  );
}

function StepBlock({
  article,
  direction,
  onOpen,
}: {
  article: { slug: string; title: string };
  direction: "previous" | "next";
  onOpen: (slug: string) => void;
}) {
  const isNext = direction === "next";
  return (
    <Link
      href={helpArticleHref(article.slug)}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onOpen(article.slug);
      }}
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-[6px] px-3 py-2.5 transition-colors",
        "bg-[#37352F]/[0.03] dark:bg-white/[0.035]",
        notion.hover,
        isNext && "items-end text-right sm:col-start-2",
      )}
    >
      <span className={cn("text-xs leading-4", notion.faint)}>{isNext ? "Next" : "Previous"}</span>
      <span className={cn("max-w-full truncate text-sm font-medium leading-5", notion.text)}>{article.title}</span>
    </Link>
  );
}

/** The globe and the language's code; its menu swaps the article for a translation in place. */
function LanguageButton({ locale, locales, onPick }: { locale: string; locales: string[]; onPick: (code: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <BarTip label="Language">
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Language: ${helpLocale(locale)?.name ?? locale}`}
            className={cn(
              "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#F1F1EF] pl-2 pr-1.5 text-[13px] font-medium leading-4 transition-colors hover:bg-[#E9E9E7] focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/[0.06] dark:hover:bg-white/[0.09]",
              notion.text,
            )}
          >
            <HelpFlag locale={locale} className={notion.text} />
            <span className="uppercase">{locale}</span>
            <CaretDownIcon aria-hidden className={cn("size-3", notion.icon)} />
          </button>
        </PopoverTrigger>
      </BarTip>
      <PopoverContent list align="end" className="w-fit min-w-0">
        <PopoverList>
          {locales.map((code) => (
            <PopoverListItem
              key={code}
              data-selected={code === locale}
              aria-current={code === locale ? "true" : undefined}
              onClick={() => {
                setOpen(false);
                if (code !== locale) onPick(code);
              }}
              className="gap-2.5 py-1.5 pl-2 pr-2"
            >
              <HelpLanguageRow code={code} selected={code === locale} />
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

function MoreMenu({ href, title }: { href: string; title: string }) {
  const [open, setOpen] = React.useState(false);
  const url = `${window.location.origin}${href}`;
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <BarTip label="More">
        <PopoverTrigger asChild>
          <button type="button" aria-label="More" className={barButtonClass}>
            <DotsIcon />
          </button>
        </PopoverTrigger>
      </BarTip>
      <PopoverContent align="end" list className="w-fit min-w-0">
        <PopoverList>
          <PopoverListItem onClick={run(() => void copyPostLink(url))}>
            <LinkPropIcon className={cn("size-4", notion.icon)} />
            Copy link
          </PopoverListItem>
          <PopoverListItem onClick={run(() => void sharePostLink(url, title))}>
            <ShareIcon className={cn("size-4", notion.icon)} />
            Share
          </PopoverListItem>
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** The words under a heading, up to the next one, as the rendered article shows them. */
function sectionText(heading: Element) {
  const parts: string[] = [];
  let node = heading.nextElementSibling;
  while (node && !/^H[1-6]$/.test(node.tagName)) {
    const text = node.textContent?.replace(/\s+/g, " ").trim();
    if (text) parts.push(text);
    if (parts.join(" ").length > 320) break;
    node = node.nextElementSibling;
  }
  return parts.join(" ");
}

/**
 * The outline as dashes on the peek's left edge, one per heading, the section being read darker
 * (the one the answer quotes in blue). Each dash takes you to its section; pointing at one shows
 * what that section says.
 */
function Outline({
  headings,
  scrollRef,
  quotedSection,
}: {
  headings: HelpHeading[];
  scrollRef: React.RefObject<HTMLDivElement | null>;
  quotedSection: number | null;
}) {
  const [active, setActive] = React.useState(0);
  const [preview, setPreview] = React.useState<{ index: number; top: number; text: string } | null>(null);
  const top = Math.min(...headings.map((h) => h.level));

  const find = React.useCallback(
    (id: string) => scrollRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`) ?? null,
    [scrollRef],
  );

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      // The last heading near the top is the section being read. A dash and a quoted passage both
      // bring their section's heading above this line.
      const edge = el.getBoundingClientRect().top + 110;
      let current = 0;
      headings.forEach((h, i) => {
        const node = find(h.id);
        if (node && node.getBoundingClientRect().top <= edge) current = i;
      });
      // At the very bottom the last section is the one being read, however short.
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) current = headings.length - 1;
      setActive(current);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, [headings, scrollRef, find]);

  const jump = (id: string) => {
    const el = scrollRef.current;
    const node = find(id);
    if (!el || !node) return;
    el.scrollTo({ top: el.scrollTop + node.getBoundingClientRect().top - el.getBoundingClientRect().top - 24, behavior: "smooth" });
  };

  const show = (index: number, target: HTMLElement) => {
    const node = find(headings[index]!.id);
    setPreview({ index, top: target.offsetTop + target.offsetHeight / 2, text: node ? sectionText(node) : "" });
  };

  const shown = preview ? headings[preview.index] : undefined;

  return (
    <nav aria-label="On this page" className="absolute left-0 top-1/2 z-10 hidden -translate-y-1/2 sm:block" onMouseLeave={() => setPreview(null)}>
      <div className="flex flex-col py-2">
        {headings.map((h, i) => (
          <button
            key={h.id}
            type="button"
            aria-label={h.text}
            aria-current={i === active ? "location" : undefined}
            onClick={() => jump(h.id)}
            onMouseEnter={(event) => show(i, event.currentTarget)}
            onFocus={(event) => show(i, event.currentTarget)}
            onBlur={() => setPreview(null)}
            // Each one reaches to the next, so moving down the dashes never drops the preview.
            className="group/dash flex h-2 w-11 cursor-pointer items-center pl-4 outline-none"
          >
            <span
              aria-hidden
              className={cn(
                "block h-0.5 rounded-full transition-[background-color,width] duration-150",
                h.level > top ? "w-2.5" : "w-3.5",
                "group-hover/dash:w-[18px] group-focus-visible/dash:w-[18px]",
                i === quotedSection
                  ? "bg-[#337EA9] dark:bg-[#5FA4CF]"
                  : i === active
                    ? "bg-[#37352F] dark:bg-[#D4D4D4]"
                    : "bg-[#D3D3D1] group-hover/dash:bg-[#9B9A97] dark:bg-white/[0.18] dark:group-hover/dash:bg-white/40",
              )}
            />
          </button>
        ))}
      </div>
      {preview && shown ? (
        <div
          aria-hidden
          style={{ top: preview.top }}
          className={cn(floatingCardClass, "pointer-events-none absolute left-11 w-72 -translate-y-1/2 px-3.5 py-3")}
        >
          <p className={cn("m-0 flex items-center gap-2 text-[13px] font-semibold leading-[18px]", notion.text)}>
            <span className="min-w-0 flex-1 truncate">{shown.text}</span>
            {preview.index === quotedSection ? (
              <span className="shrink-0 rounded-[4px] bg-[#E3F0F6] px-1.5 text-[11px] font-medium leading-[18px] text-[#2B6A8E] dark:bg-[#1B3340] dark:text-[#9CC9E6]">
                Quoted
              </span>
            ) : null}
          </p>
          {preview.text ? (
            <p className={cn("m-0 mt-1 line-clamp-4 text-[13px] leading-[19px]", notion.label)}>{preview.text}</p>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}

const squash = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Marks the block the answer quoted (globals.css paints `data-help-quoted`) and brings it into
 * view. Returns which section it sits in, for the outline. The body renders a moment after the
 * peek, so it looks again for a little while.
 */
function useQuotedPassage(scrollRef: React.RefObject<HTMLDivElement | null>, quote: string | undefined, content: unknown) {
  const [section, setSection] = React.useState<number | null>(null);

  React.useEffect(() => {
    const needle = quote ? squash(quote).slice(0, 60) : "";
    if (needle.length < 12) return;
    let marked: HTMLElement | null = null;
    let tries = 0;
    const find = () => {
      const root = scrollRef.current?.querySelector(".ProseMirror");
      if (!root) return false;
      const blocks = Array.from(root.querySelectorAll<HTMLElement>("p, li, blockquote, td, th, h1, h2, h3, h4, h5, h6"));
      const hits = blocks.filter((b) => squash(b.textContent ?? "").includes(needle));
      if (hits.length === 0) return false;
      // The innermost one: a list item's paragraph rather than the whole item.
      marked = hits.reduce((a, b) => ((b.textContent ?? "").length < (a.textContent ?? "").length ? b : a));
      marked.setAttribute("data-help-quoted", "");
      const headings = Array.from(root.querySelectorAll("h1, h2, h3, h4, h5, h6")).filter((h) => h.textContent?.trim());
      let index: number | null = null;
      headings.forEach((h, i) => {
        if (h === marked || h.compareDocumentPosition(marked!) & Node.DOCUMENT_POSITION_FOLLOWING) index = i;
      });
      setSection(index);
      const el = scrollRef.current!;
      el.scrollTo({ top: el.scrollTop + marked.getBoundingClientRect().top - el.getBoundingClientRect().top - 140 });
      return true;
    };
    const timer = window.setInterval(() => {
      if (find() || ++tries > 30) window.clearInterval(timer);
    }, 100);
    return () => {
      window.clearInterval(timer);
      (marked as HTMLElement | null)?.removeAttribute("data-help-quoted");
    };
  }, [quote, content, scrollRef]);

  return section;
}

function PeekSkeleton() {
  const bar = "rounded-[4px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]";
  return (
    <div aria-busy className={cn(peekColumn, "flex animate-pulse flex-col pt-6")}>
      <span className="sr-only">Loading article</span>
      <div className={cn(bar, "h-9 w-3/4")} />
      <div className="mt-6 flex flex-col gap-4">
        {[20, 36, 28].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <div className={cn(bar, "h-4 w-28 sm:w-36")} />
            <div className={cn(bar, "h-4")} style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-3">
        {["w-full", "w-[92%]", "w-[84%]", "w-[60%]"].map((width) => (
          <div key={width} className={cn(bar, "h-3.5", width)} />
        ))}
      </div>
    </div>
  );
}
