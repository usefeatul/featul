"use client";

import { BarTip } from "@/components/requests/page/RequestBar";
import { useState, type ReactNode } from "react";
import { HELP_ORIGINAL_LOCALE, HELP_TRANSLATION_LOCALES, helpLocale, sortByLocale } from "@featul/api/help/locales";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListBack,
  PopoverListItem,
  PopoverSeparator,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, CheckCircle, ChevronLeftIcon, EditIcon, Plus } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import type { HelpArticleLanguage } from "../types";
import { LanguageFlag } from "./flags";

export type TranslateFrom = "blank" | "ai";

/** What a translation needs, in a word and a colour. */
export function languageState({ status, outdated }: HelpArticleLanguage) {
  if (outdated) return { label: "Out of date", text: "text-[#C99A4B]", Icon: AlertCircle };
  if (status === "published") return { label: "Published", text: "text-[#6C9B7D]", Icon: CheckCircle };
  return { label: "Draft", text: "text-[#9B9A97] dark:text-[#7F7F7F]", Icon: EditIcon };
}

const note = "ml-auto pl-4 text-xs";

/** Opens an article's languages, or starts a new one. */
export function LanguageMenu({
  languages,
  locale,
  onOpen,
  onCreate,
  addOnly = false,
  align = "start",
  tip,
  children,
}: {
  languages: HelpArticleLanguage[];
  /** The one on screen. */
  locale: string;
  onOpen: (locale: string) => void;
  onCreate: (locale: string, from: TranslateFrom) => void;
  /** Leaves out the languages the article already has. */
  addOnly?: boolean;
  align?: "start" | "end";
  /** Names the button on hover, when it is only an icon or a flag. */
  tip?: string;
  /** The button that opens it. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const has = sortByLocale(languages);
  const missing = HELP_TRANSLATION_LOCALES.filter((l) => !has.some((language) => language.locale === l.code));

  const close = () => {
    setOpen(false);
    setAdding(null);
  };
  const pick = (run: () => void) => () => {
    close();
    run();
  };

  const starts: { from: TranslateFrom; title: string; detail: string }[] = [
    { from: "ai", title: "Translate from English", detail: "AI drafts it, you check" },
    { from: "blank", title: "Write it yourself", detail: "English stays beside it" },
  ];

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setAdding(null);
      }}
    >
      {tip ? (
        <BarTip label={tip}>
          <PopoverTrigger asChild>{children}</PopoverTrigger>
        </BarTip>
      ) : (
        <PopoverTrigger asChild>{children}</PopoverTrigger>
      )}
      <PopoverContent list align={align} className="w-fit min-w-0">
        {adding ? (
          <PopoverList key="from">
            <PopoverListBack onClick={() => setAdding(null)}>
              <ChevronLeftIcon className="size-3.5" />
              <LanguageFlag locale={adding} />
              <span>{helpLocale(adding).name}</span>
            </PopoverListBack>
            {starts.map((start) => (
              <PopoverListItem
                key={start.from}
                role="menuitem"
                className="flex-col items-start gap-0.5"
                onClick={pick(() => onCreate(adding, start.from))}
              >
                <span className="text-sm">{start.title}</span>
                <span className={cn("text-xs", notion.faint)}>{start.detail}</span>
              </PopoverListItem>
            ))}
          </PopoverList>
        ) : (
          <PopoverList key="all" className="rounded-[inherit]">
            {addOnly ? null : (
              <>
                <PopoverListItem
                  role="menuitemradio"
                  aria-checked={locale === HELP_ORIGINAL_LOCALE}
                  onClick={pick(() => onOpen(HELP_ORIGINAL_LOCALE))}
                >
                  <LanguageFlag locale={HELP_ORIGINAL_LOCALE} />
                  <span className="text-sm">English</span>
                  <span className={cn(note, notion.faint)}>Original</span>
                </PopoverListItem>
                {has.map((language) => {
                  const state = languageState(language);
                  return (
                    <PopoverListItem
                      key={language.locale}
                      role="menuitemradio"
                      aria-checked={language.locale === locale}
                      onClick={pick(() => onOpen(language.locale))}
                    >
                      <LanguageFlag locale={language.locale} />
                      <span className="text-sm">{helpLocale(language.locale).name}</span>
                      <span className={cn(note, state.text)}>{state.label}</span>
                    </PopoverListItem>
                  );
                })}
                {missing.length ? <PopoverSeparator /> : null}
              </>
            )}
            {missing.length ? <p className={cn("m-0 px-2 py-1 text-xs", notion.faint)}>Add a language</p> : null}
            {missing.map((language) => (
              <PopoverListItem
                key={language.code}
                role="menuitem"
                title={language.english}
                onClick={() => setAdding(language.code)}
              >
                <LanguageFlag locale={language.code} />
                <span className="text-sm">{language.name}</span>
              </PopoverListItem>
            ))}
          </PopoverList>
        )}
      </PopoverContent>
    </Popover>
  );
}

const chip = cn(
  "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-[5px] px-1.5 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.text,
  notion.hover,
);

/** The "Languages" property: English, each translation and its state, and adding one. */
export function LanguagesValue({
  languages,
  onOpen,
  onCreate,
}: {
  languages: HelpArticleLanguage[];
  onOpen: (locale: string) => void;
  onCreate: (locale: string, from: TranslateFrom) => void;
}) {
  return (
    <span className="-ml-1 flex flex-wrap items-center gap-1 py-1">
      <span className={cn(chip, "cursor-default bg-[#37352F]/[0.08] hover:bg-[#37352F]/[0.08] dark:bg-white/[0.09] dark:hover:bg-white/[0.09]")}>
        <LanguageFlag locale={HELP_ORIGINAL_LOCALE} />
        English
        <span className={cn("text-xs", notion.faint)}>Original</span>
      </span>
      {sortByLocale(languages).map((language) => {
        const state = languageState(language);
        return (
          <button
            key={language.locale}
            type="button"
            onClick={() => onOpen(language.locale)}
            title={state.label}
            aria-label={`${helpLocale(language.locale).english}, ${state.label}`}
            className={chip}
          >
            <LanguageFlag locale={language.locale} />
            {helpLocale(language.locale).name}
            <state.Icon aria-hidden className={cn("-ml-0.5 size-3 shrink-0", state.text)} />
          </button>
        );
      })}
      <LanguageMenu languages={languages} locale={HELP_ORIGINAL_LOCALE} onOpen={onOpen} onCreate={onCreate} addOnly tip="Add a language">
        <button type="button" aria-label="Add a language" className={cn(chip, "px-1.5", notion.label)}>
          <Plus className="size-3.5" />
        </button>
      </LanguageMenu>
    </span>
  );
}
