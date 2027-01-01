"use client";

import { BarTip } from "@/components/requests/page/RequestBar";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { HELP_ORIGINAL_LOCALE, helpLocale, sortByLocale } from "@featul/api/help/locales";
import { toUrlSlug } from "@featul/api/shared/slug";
import { cn } from "@featul/ui/lib/utils";
import { sanitizeTyping } from "@/components/changelog/EntryUrlRow";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Check, ExternalLink, LoaderIcon } from "@/components/global/icons";
import { ShortcutKey } from "@/components/global/keys";
import { notion } from "@/components/requests/page/notion";
import type { HelpArticleLanguage } from "../types";
import { articleUrl } from "./bits";
import { LanguageFlag } from "./flags";

type Props = {
  workspaceSlug: string;
  articleId: string;
  /** The English article's address words, which a translation without its own uses too. */
  slug: string;
  published: boolean;
  languages: HelpArticleLanguage[];
  onSaved: (locale: string, slug: string | null) => void;
};

/**
 * The "Address" property. With translations, a row of flags picks the language and the one
 * line below shows and edits that language's address, so the property stays two lines tall
 * however many languages the article has.
 */
export function ArticleAddresses({ workspaceSlug, articleId, slug, published, languages, onSaved }: Props) {
  const [picked, setPicked] = useState<string>(HELP_ORIGINAL_LOCALE);
  const lines = [
    { locale: HELP_ORIGINAL_LOCALE, own: slug, live: published },
    ...sortByLocale(languages).map((language) => ({
      locale: language.locale,
      own: language.slug,
      live: published && language.status === "published",
    })),
  ];
  // A language that was taken away hands the line back to English.
  const line = lines.find((l) => l.locale === picked) ?? lines[0]!;
  const many = lines.length > 1;

  return (
    <span className="flex w-full min-w-0 flex-col">
      {many ? (
        <span role="group" aria-label="Address language" className="-ml-1.5 flex min-h-[30px] flex-wrap items-center gap-0.5">
          {lines.map((l, i) => {
            const name = helpLocale(l.locale).english;
            const own = l.locale !== HELP_ORIGINAL_LOCALE && Boolean(l.own);
            return (
              <Fragment key={l.locale}>
                {i === 1 ? <span aria-hidden className="mx-1 h-3.5 w-px bg-[#37352F]/15 dark:bg-white/10" /> : null}
                <ActionTooltip label={own ? `${name} · own address` : name} side="top">
                  <button
                    type="button"
                    aria-pressed={l.locale === line.locale}
                    aria-label={`Show the ${name} address`}
                    onClick={() => setPicked(l.locale)}
                    className={cn(
                      "relative flex h-6 w-7 cursor-pointer items-center justify-center [border-radius:6px] transition-colors",
                      l.locale === line.locale ? "bg-[#37352F]/[0.08] dark:bg-white/10" : notion.hover,
                    )}
                  >
                    <LanguageFlag locale={l.locale} />
                    {own ? (
                      <span
                        aria-hidden
                        className="absolute right-0.5 top-0.5 flex size-[9px] items-center justify-center rounded-full bg-[#4DAB6B] text-white"
                      >
                        <Check className="size-[6.5px]" strokeWidth={4.5} />
                      </span>
                    ) : null}
                  </button>
                </ActionTooltip>
              </Fragment>
            );
          })}
        </span>
      ) : null}
      <AddressLine
        // A save from elsewhere starts the field over from what is saved.
        key={`${line.locale}:${line.own ?? ""}:${slug}`}
        workspaceSlug={workspaceSlug}
        articleId={articleId}
        locale={line.locale}
        own={line.own}
        english={slug}
        live={line.live}
        onSaved={(next) => onSaved(line.locale, next)}
      />
    </span>
  );
}

function AddressLine({
  workspaceSlug,
  articleId,
  locale,
  own,
  english,
  live,
  onSaved,
}: {
  workspaceSlug: string;
  articleId: string;
  locale: string;
  /** Null for a translation that uses the English words. */
  own: string | null;
  english: string;
  live: boolean;
  onSaved: (slug: string | null) => void;
}) {
  const original = locale === HELP_ORIGINAL_LOCALE;
  const saved = own ?? "";
  const [value, setValue] = useState(saved);
  const [saving, setSaving] = useState(false);

  const next = toUrlSlug(value);
  // English always needs words; a translation can be cleared back to the English ones.
  const changed = original ? Boolean(next) && next !== saved : (next === english ? "" : next) !== saved;
  const shown = own ?? english;
  const href = `${articleUrl(workspaceSlug, shown)}${original ? "" : `/${locale}`}`;
  const name = helpLocale(locale).english;

  const save = async () => {
    if (!changed || saving) return;
    setSaving(true);
    try {
      const res = await client.help.articleAddress.$post({
        slug: workspaceSlug,
        articleId,
        locale: locale as never,
        address: next,
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { message?: string } | null)?.message);
      const { slug } = (await res.json()) as { slug: string | null };
      setValue(slug ?? "");
      onSaved(slug);
      toast.success(`${name} address updated`);
    } catch (error) {
      toast.error((error as { message?: string })?.message || `Couldn't update the ${name} address`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <span className="flex min-w-0 flex-col">
      <span className="group/address flex h-[30px] min-w-0 items-center gap-2 text-sm">
        <label className="flex min-w-0 cursor-text items-center">
          <span className={cn("shrink-0", notion.faint)}>/help/articles/</span>
          <input
            value={value}
            onChange={(event) => setValue(sanitizeTyping(event.target.value))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void save();
              } else if (event.key === "Escape") {
                // Puts the saved words back; with nothing to undo, lets go of the field.
                if (value !== saved) setValue(saved);
                else event.currentTarget.blur();
              }
            }}
            disabled={saving}
            placeholder={original ? undefined : english}
            aria-label={`${name} address`}
            // The peek reads this to let Escape undo the edit instead of closing.
            data-pending-edit={value !== saved || undefined}
            spellCheck={false}
            autoComplete="off"
            maxLength={120}
            className={cn(
              "min-w-[1ch] max-w-full bg-transparent outline-none [field-sizing:content] disabled:cursor-default",
              notion.text,
              "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
            )}
          />
          {original ? null : <span className={cn("shrink-0", notion.faint)}>/{locale}</span>}
        </label>
        {saving ? (
          <LoaderIcon className="size-3.5 shrink-0 text-muted-foreground" />
        ) : changed ? (
          <ShortcutKey className="shrink-0">↵</ShortcutKey>
        ) : !original && !own ? (
          <span className={cn("shrink-0 text-xs", notion.faint)}>Same as English</span>
        ) : null}
        {live && !changed ? (
          <BarTip label={`Open the ${name} article`}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open the ${name} article`}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center [border-radius:6px] opacity-0 transition-opacity group-hover/address:opacity-100 focus-visible:opacity-100",
                notion.hover,
                notion.faint,
              )}
            >
              <ExternalLink className="size-3.5" />
            </a>
          </BarTip>
        ) : null}
      </span>
      {live && changed ? (
        <p role="status" className={cn("m-0 pb-1 text-[12.5px] leading-[18px]", notion.faint)}>
          Links to /{shown}
          {original ? "" : `/${locale}`} will lead here.
        </p>
      ) : null}
    </span>
  );
}
