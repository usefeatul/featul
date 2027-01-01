"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { HelpArticleAnalytics, HelpArticleDay } from "@featul/api/help/analytics";
import type { HelpChangelogPost } from "@featul/api/help/changelog-links";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "@featul/api/help/locales";
import { Checkbox } from "@featul/ui/components/checkbox";
import { cn } from "@featul/ui/lib/utils";
import { notion, notionChip, type NotionColor } from "@/components/requests/page/notion";
import { useHelpChangelogPosts, useLinkFromChangelogDraft } from "@/hooks/useHelpChangelogPosts";
import type { HelpArticleLanguage } from "../types";
import { LanguageMenu, type TranslateFrom } from "./languages";
import { NextStep, StepRow, StepToggle } from "./moments";
import { dayLabel, number } from "./trends";

/**
 * The Next step card of the article analytics panel (Paper "Card + Notion"): our card and rows,
 * each opening in place with Notion pieces inside (properties and tags, to-dos, a page list).
 */

type Step = "edit" | "translation" | "changelog";

const chipClass = "inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-[4px] px-1.5 text-xs leading-4 tabular-nums";
const chip = (color: NotionColor) => cn(chipClass, notionChip[color].chip);

const blueButtonClass =
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] bg-[#2383E2] px-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-[#2383E2]";
const outlineButtonClass = cn(
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] border border-[#37352F]/[0.16] px-2.5 text-[13px] font-medium transition-colors dark:border-white/[0.12]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40",
  notion.text,
  notion.hover,
);
const textLinkClass = "cursor-pointer text-[13px] font-medium text-[#2383E2] hover:underline dark:text-[#529CCA]";

const ICONS = {
  thumb: "M2 21h3V9H2v12Zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6c-.4.4-.6.9-.6 1.4v10a2 2 0 0 0 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2Z",
  search: "M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2Z",
  page: "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 1.5V9h5.5L13 3.5Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
  refresh: "M17.6 6.4A8 8 0 1 0 19.7 14h-2.1a6 6 0 1 1-1.4-6.2L13 11h7V4l-2.4 2.4Z",
} as const;

function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn("size-4 shrink-0", notion.icon, className)}>
      <path d={ICONS[name]} fill="currentColor" />
    </svg>
  );
}

/** A Notion property inside an open row: an icon and a name, then the value. */
function DetailProperty({ icon, label, children }: { icon: keyof typeof ICONS; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[26px] items-center gap-2 text-[13px]">
      <span className={cn("flex w-[110px] shrink-0 items-center gap-1.5", notion.label)}>
        <Icon name={icon} className="size-3.5" />
        {label}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</span>
    </div>
  );
}

export type NextStepsProps = {
  workspaceSlug: string;
  articleId: string;
  title: string;
  /** The article's public address, which a changelog post links to; unset until it has one. */
  articleHref?: string;
  data: HelpArticleAnalytics;
  helpful: number | null;
  onOpenEditor: () => void;
  onSeeVersion?: (versionId: string) => void;
  onOpenLanguage: (locale: string) => void;
  languages?: HelpArticleLanguage[];
  onCreateLanguages?: (locales: string[], from: TranslateFrom) => void;
};

export function NextSteps(props: NextStepsProps) {
  const { workspaceSlug, data, helpful, languages, onCreateLanguages } = props;
  const [open, setOpen] = useState<Step | null>(null);
  const toggle = (step: Step) => (next: boolean) => setOpen(next ? step : null);

  return (
    <NextStep>
      <StepToggle
        glyph="pencil"
        tone="gray"
        title="Edit the article"
        reason={editReason(data, helpful)}
        open={open === "edit"}
        onOpenChange={toggle("edit")}
      >
        <EditDetail {...props} />
      </StepToggle>
      {languages && onCreateLanguages ? (
        <StepToggle
          glyph="globe"
          tone="purple"
          title="Add a translation"
          reason={translationReason(data, languages)}
          open={open === "translation"}
          onOpenChange={toggle("translation")}
        >
          <TranslationDetail {...props} languages={languages} onCreateLanguages={onCreateLanguages} />
        </StepToggle>
      ) : null}
      {props.articleHref ? (
        <StepToggle
          glyph="megaphone"
          tone="blue"
          title="Link it from a changelog post"
          reason={changelogReason(data)}
          open={open === "changelog"}
          onOpenChange={toggle("changelog")}
        >
          <ChangelogDetail {...props} articleHref={props.articleHref} />
        </StepToggle>
      ) : (
        <StepRow
          glyph="megaphone"
          tone="blue"
          title="Link it from a changelog post"
          reason={changelogReason(data)}
          href={`/workspaces/${workspaceSlug}/changelog/new`}
        />
      )}
    </NextStep>
  );
}

/** Yes and no votes a day, stacked, no taller than a line of text. */
function VoteBars({ series }: { series: HelpArticleDay[] }) {
  const most = Math.max(1, ...series.map((day) => day.helpful + day.notHelpful));
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="img"
        aria-label={`Yes and no votes a day over the last ${series.length} days`}
        className={cn("flex h-9 items-end", series.length > 45 ? "gap-px" : "gap-[3px]")}
      >
        {series.map((day) => {
          const votes = day.helpful + day.notHelpful;
          return (
            <span
              key={day.day}
              title={`${dayLabel(day.day)}: ${day.helpful} yes, ${day.notHelpful} no`}
              className="flex h-full min-w-0 flex-1 flex-col-reverse gap-px"
            >
              {votes === 0 ? (
                <span className="h-0.5 shrink-0 rounded-[1px] bg-[#37352F]/[0.09] dark:bg-white/[0.08]" />
              ) : (
                <>
                  {day.helpful > 0 ? (
                    <span className="shrink-0 rounded-[2px] bg-[#6C9B7D]" style={{ height: `${(day.helpful / most) * 100}%` }} />
                  ) : null}
                  {day.notHelpful > 0 ? (
                    <span className="shrink-0 rounded-[2px] bg-[#E16F64]" style={{ height: `${(day.notHelpful / most) * 100}%` }} />
                  ) : null}
                </>
              )}
            </span>
          );
        })}
      </div>
      <div className={cn("flex justify-between text-[11px] leading-[14px] tabular-nums", notion.faint)}>
        <span>{series[0] ? dayLabel(series[0].day) : ""}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

function EditDetail({ data, onOpenEditor, onSeeVersion }: NextStepsProps) {
  const votes = data.helpful + data.notHelpful;
  const lastEdit = data.events.find((event) => event.kind === "edit" && event.versionId);
  const searches = data.searches.allowed ? data.searches.items.slice(0, 2) : [];
  return (
    <>
      <DetailProperty icon="thumb" label="Helpful">
        {votes > 0 ? (
          <>
            <span className={chip("green")}>{number(data.helpful)} yes</span>
            <span className={chip("red")}>{number(data.notHelpful)} no</span>
            <span className={cn("ml-auto text-xs", notion.faint)}>Last {data.days} days</span>
          </>
        ) : (
          <span className={notion.placeholder}>No votes in {data.days} days</span>
        )}
      </DetailProperty>
      {votes > 0 ? <VoteBars series={data.series} /> : null}
      {searches.length ? (
        <DetailProperty icon="search" label="Searches">
          {searches.map((item) => (
            <span key={item.query} className={cn(chip("gray"), "max-w-full")}>
              <span className="truncate">{item.query}</span>
              <span className="pl-1 opacity-60">{number(item.count)}</span>
            </span>
          ))}
        </DetailProperty>
      ) : null}
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onOpenEditor} className={blueButtonClass}>
          Open the editor
        </button>
        {lastEdit?.versionId && onSeeVersion ? (
          <button
            type="button"
            onClick={() => onSeeVersion(lastEdit.versionId!)}
            className={cn("flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-1.5 text-[13px]", notion.text, notion.hover)}
          >
            <Icon name="page" className="size-3.5" />
            <span className={notion.link}>{dayLabel(lastEdit.day)} edit</span>
          </button>
        ) : null}
      </div>
    </>
  );
}

function TranslationDetail({
  data,
  languages,
  onOpenLanguage,
  onCreateLanguages,
}: NextStepsProps & { languages: HelpArticleLanguage[]; onCreateLanguages: (locales: string[], from: TranslateFrom) => void }) {
  const missing = data.missingLocales;
  const outdated = languages.filter((language) => language.outdated);
  // Every missing language starts ticked.
  const [unticked, setUnticked] = useState<Set<string>>(() => new Set());
  const picked = missing.filter((locale) => !unticked.has(locale));
  const tick = (locale: string, on: boolean) =>
    setUnticked((current) => {
      const next = new Set(current);
      if (on) next.delete(locale);
      else next.add(locale);
      return next;
    });

  return (
    <>
      {missing.length || outdated.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {missing.map((locale) => {
            const name = helpLocale(locale).english;
            return (
              <li key={locale} className="flex min-h-7 items-center gap-2 text-sm">
                <label className="flex min-w-0 cursor-pointer items-center gap-2">
                  <Checkbox
                    checked={!unticked.has(locale)}
                    onCheckedChange={(value) => tick(locale, Boolean(value))}
                    aria-label={`Translate into ${name}`}
                    className="size-4 cursor-pointer rounded-[3px] border-[#C7C6C4] bg-white shadow-none data-[checked]:border-transparent data-[checked]:bg-[#2383E2] dark:border-white/30 dark:bg-transparent dark:data-[checked]:bg-[#2383E2]"
                  />
                  <span className={cn("truncate", notion.text)}>{name}</span>
                </label>
                <span className={chip("red")}>Missing</span>
              </li>
            );
          })}
          {outdated.map((language) => (
            <li key={language.locale} className="flex min-h-7 items-center gap-2 text-sm">
              <Icon name="refresh" />
              <span className={cn("truncate", notion.text)}>{helpLocale(language.locale).english}</span>
              <span className={chip("yellow")}>Out of date</span>
              <button type="button" onClick={() => onOpenLanguage(language.locale)} className={cn("ml-1", textLinkClass)}>
                Open
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <LanguageMenu languages={languages} locale={HELP_ORIGINAL_LOCALE} onOpen={onOpenLanguage} onCreate={(locale, from) => onCreateLanguages([locale], from)} addOnly>
        <button
          type="button"
          className={cn("-mx-1.5 -my-1 flex h-7 w-fit cursor-pointer items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.faint, notion.hover)}
        >
          <Icon name="plus" />
          {missing.length ? "Another language" : "Pick a language"}
        </button>
      </LanguageMenu>
      {missing.length ? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" disabled={!picked.length} onClick={() => onCreateLanguages(picked, "ai")} className={blueButtonClass}>
              {picked.length === 1 ? `Translate into ${helpLocale(picked[0]!).english} with AI` : `Translate ${picked.length || ""} with AI`}
            </button>
            <button type="button" disabled={!picked.length} onClick={() => onCreateLanguages(picked, "blank")} className={outlineButtonClass}>
              {picked.length === 1 ? "Start it blank" : "Start them blank"}
            </button>
          </div>
          <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>
            Each one is made as a draft in its own language tab. Nothing goes live until you publish it.
          </p>
        </>
      ) : null}
    </>
  );
}

function ChangelogDetail({ workspaceSlug, articleId, title, articleHref }: NextStepsProps & { articleHref: string }) {
  const { data: posts, isPending, isError } = useHelpChangelogPosts(workspaceSlug, articleId, true);
  const link = useLinkFromChangelogDraft(workspaceSlug, articleId);
  const newHref = `/workspaces/${workspaceSlug}/changelog/new?${new URLSearchParams({ link: articleHref, text: title || articleHref })}`;

  const addLink = (post: HelpChangelogPost) =>
    link.mutate(
      { entryId: post.id, href: articleHref },
      {
        onSuccess: () => toast.success(`Linked from “${post.title || "Untitled"}”`),
        onError: (error) => toast.error(error instanceof Error && error.message ? error.message : "Couldn't add the link"),
      },
    );

  return (
    <ul className="-mx-1.5 -my-1 flex list-none flex-col p-0">
      {isPending ? (
        [0, 1].map((row) => (
          <li key={row} className="flex h-8 items-center gap-2 px-1.5">
            <span className="size-4 rounded-[3px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]" />
            <span className="h-3 w-32 rounded-[3px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]" />
          </li>
        ))
      ) : isError ? (
        <li className={cn("flex h-8 items-center px-1.5 text-[13px]", notion.faint)}>Couldn&apos;t load changelog posts.</li>
      ) : (
        posts?.map((post) => {
          const adding = link.isPending && link.variables?.entryId === post.id;
          return (
            <li key={post.id} className={cn("group flex h-8 items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.hover)}>
              <Link
                href={`/workspaces/${workspaceSlug}/changelog/${post.id}/edit`}
                className="flex min-w-0 cursor-pointer items-center gap-2"
              >
                <Icon name="page" />
                <span className={cn("truncate", notion.text)}>{post.title || "Untitled"}</span>
              </Link>
              <span className={chip(post.status === "draft" ? "gray" : "green")}>{post.status === "draft" ? "Draft" : "Published"}</span>
              {post.publishedAt ? (
                <span className={cn("shrink-0 text-xs tabular-nums", notion.faint)}>{dayLabel(post.publishedAt.slice(0, 10))}</span>
              ) : null}
              <span className="ml-auto flex shrink-0 items-center pl-2">
                {post.linksIt ? (
                  <span className={cn("text-xs", notion.label)}>✓ Links it</span>
                ) : post.status === "draft" ? (
                  <button
                    type="button"
                    disabled={link.isPending}
                    onClick={() => addLink(post)}
                    className={cn(
                      "inline-flex h-6 cursor-pointer items-center rounded-[5px] bg-[#2383E2] px-2 text-xs font-medium text-white transition-[colors,opacity] hover:bg-[#0077D4] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default",
                      // Shown on hover where there is a pointer; always on touch screens.
                      !adding && "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100",
                    )}
                  >
                    {adding ? "Adding…" : "Add link"}
                  </button>
                ) : null}
              </span>
            </li>
          );
        })
      )}
      <li>
        <Link href={newHref} className={cn("flex h-8 items-center gap-2 rounded-[6px] px-1.5 text-sm", notion.faint, notion.hover)}>
          <Icon name="plus" />
          New post that links it
        </Link>
      </li>
    </ul>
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
