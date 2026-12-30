"use client";

import { useEffect, useState, type MutableRefObject, type ReactNode } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { helpLocale } from "@featul/api/help/locales";
import type { JSONContent, MentionSuggestionItem } from "@featul/editor";
import { Switch } from "@featul/ui/components/switch";
import { cn } from "@featul/ui/lib/utils";
import { FeedEditor } from "@/components/editor/editor";
import { AlertCircle } from "@/components/global/icons";
import { HelpArticleBody } from "@/components/subdomain/help/HelpArticleBody";
import { EditableTitle, EditFooter } from "@/components/requests/page/editable";
import { notion } from "@/components/requests/page/notion";
import { waitForArticleSave } from "@/hooks/useArticleEditor";
import { helpTranslationKey, useTranslationEditor, type HelpTranslationRecord } from "@/hooks/useTranslationEditor";
import { ArticleBar } from "./ArticleBar";
import { shortDay } from "./bits";
import { LanguageFlag } from "./flags";

export type OriginalText = {
  title: string;
  summary: string;
  content: JSONContent | undefined;
  updatedAt?: string | Date;
};

type Props = {
  workspaceSlug: string;
  articleId: string;
  locale: string;
  size: "page" | "peek";
  original: OriginalText;
  /** The translation's public address, once it has one. */
  url?: string;
  leading: ReactNode;
  /** The language picker and history button. */
  controls: ReactNode;
  mentions: MentionSuggestionItem[];
  upload: (file: File) => Promise<string>;
  prose: string;
  /** Set to this editor's save, for whoever needs it written first. */
  flushRef: MutableRefObject<() => Promise<unknown>>;
  onChanged: (translation: HelpTranslationRecord) => void;
  onDeleted: () => void;
  /** Unset where there is no history to open. */
  onSeeChanges?: (since: Date) => void;
  children: (parts: { bar: ReactNode; page: ReactNode }) => ReactNode;
};

/** "today", or "on Dec 18". */
function changedWhen(value: string | Date) {
  const day = shortDay(value);
  return day === "Today" ? "today" : `on ${day}`;
}

/** An article in another language, written beside the English it comes from. */
export function TranslationEditor(props: Props) {
  const { workspaceSlug, articleId, locale, leading, controls, size, url, children } = props;
  const { data: record, isError, isFetchedAfterMount } = useQuery<HelpTranslationRecord>({
    queryKey: helpTranslationKey(workspaceSlug, articleId, locale),
    queryFn: async () => {
      await waitForArticleSave(`${articleId}:${locale}`);
      const res = await client.help.translationGet.$get({ slug: workspaceSlug, articleId, locale: locale as never });
      return ((await res.json()) as { translation: HelpTranslationRecord }).translation;
    },
    // The editor takes this as its starting point, so it is read again every time it opens. A
    // copy kept from before would show old text, and typing would save it over the new.
    staleTime: Infinity,
    refetchOnMount: "always",
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  if (record && isFetchedAfterMount && !isError) return <Translation {...props} record={record} />;
  return (
    <>
      {children({
        bar: <ArticleBar compact={size === "peek"} leading={leading} controls={controls} status="draft" save="idle" url={url} />,
        page: (
          <p className={cn("m-0 px-6 pt-10 text-sm sm:px-14", notion.font, notion.faint)}>
            {isError ? "This translation couldn't load." : "Loading…"}
          </p>
        ),
      })}
    </>
  );
}

function Translation({
  workspaceSlug,
  articleId,
  locale,
  size,
  original,
  url,
  leading,
  controls,
  mentions,
  upload,
  prose,
  flushRef,
  onChanged,
  onDeleted,
  onSeeChanges,
  children,
  record,
}: Props & { record: HelpTranslationRecord }) {
  const translation = useTranslationEditor({ workspaceSlug, articleId, record, onChanged });
  const [showOriginal, setShowOriginal] = useState(true);
  const [focused, setFocused] = useState(false);
  const language = helpLocale(locale);
  const wide = size === "page";
  const direction = { lang: locale, dir: language.rtl ? ("rtl" as const) : undefined };

  const { flush } = translation;
  useEffect(() => {
    flushRef.current = () => flush();
    return () => {
      flushRef.current = () => Promise.resolve();
    };
  }, [flush, flushRef]);

  const remove = async () => {
    try {
      await client.help.translationDelete.$post({ slug: workspaceSlug, articleId, locale: locale as never });
      translation.discard();
      toast.success(`${language.english} translation deleted`);
      onDeleted();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Couldn't delete the translation");
    }
  };

  const bar = (
    <ArticleBar
      compact={!wide}
      split={wide && showOriginal}
      leading={leading}
      controls={
        <>
          {controls}
          <label className={cn("flex shrink-0 cursor-pointer items-center gap-2 px-2 text-[13px]", notion.label)}>
            <span className={cn("@max-[520px]/bar:hidden", wide && "hidden sm:inline")}>{wide ? "Show original" : "Original"}</span>
            <Switch size="sm" checked={showOriginal} onCheckedChange={setShowOriginal} aria-label="Show original" />
          </label>
        </>
      }
      action={
        translation.status === "draft" ? (
          <button
            type="button"
            onClick={() => translation.setStatus("published")}
            className="ml-1 flex h-7 shrink-0 cursor-pointer items-center rounded-[6px] bg-[#2383E2] px-3 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#1B74CC] focus-visible:outline-2 focus-visible:outline-ring"
          >
            Publish
            {wide ? <span className="whitespace-pre @max-[520px]/bar:hidden"> {language.english}</span> : null}
          </button>
        ) : null
      }
      status={translation.status}
      save={translation.save}
      updatedAt={translation.updatedAt}
      url={url}
      publishLabel={`Publish ${language.english}`}
      unpublishLabel={`Unpublish ${language.english}`}
      onStatusChange={translation.setStatus}
      onDelete={remove}
      deletion={{
        label: `Delete ${language.english}`,
        title: `Delete ${language.english} translation`,
        description: `The ${language.english} text and its history will be permanently removed. The English article stays.`,
      }}
    />
  );

  const columnHeading = (code: string, text: string) => (
    <div className={cn("flex items-center gap-2 pb-4 text-xs", notion.faint)}>
      <LanguageFlag locale={code} />
      <span>{text}</span>
    </div>
  );
  const heading = "m-0 text-[32px] font-bold leading-10 tracking-[-0.015em] wrap-break-word";
  const column = cn("min-w-0", wide ? "px-6 pt-8 lg:px-12" : "px-6 pt-6 sm:px-14");
  const side = showOriginal && wide;

  const page = (
    <div className={cn("pb-16", notion.font, notion.text)}>
      {/* Placed against the page's frame, not the text, so it runs from the top edge to the bottom. */}
      {side ? <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px bg-[#E9E9E7] lg:block dark:bg-white/[0.094]" /> : null}
      {translation.outdated ? (
        <div
          role="status"
          // Positioned, so it covers the divider and isn't crossed by it.
          className="relative mx-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[7px] bg-[#FBF3DB] px-3 py-2 text-sm text-[#89632A] dark:bg-[#3A3120] dark:text-[#F1E1B4]"
        >
          <AlertCircle className="size-4 shrink-0 text-[#C99A4B]" />
          <span className="min-w-0 flex-1 basis-56">
            The English article changed{original.updatedAt ? ` ${changedWhen(original.updatedAt)}` : ""}. This translation may be out
            of date.
          </span>
          {onSeeChanges ? (
            <button
              type="button"
              onClick={() => onSeeChanges(new Date(translation.updatedAt))}
              className="cursor-pointer underline underline-offset-[3px]"
            >
              See what changed
            </button>
          ) : null}
          <button type="button" onClick={translation.markUpToDate} className="cursor-pointer opacity-70 hover:opacity-100">
            Mark as up to date
          </button>
        </div>
      ) : null}

      <div className={cn("mx-auto grid w-full", side ? "max-w-[1280px] lg:grid-cols-2" : "max-w-[768px]")}>
        {showOriginal ? (
          <section
            aria-label="English original"
            className={cn(column, !wide && cn("border-b pb-6", notion.divider))}
          >
            {columnHeading("en", "English · Original · read only")}
            <div className="opacity-65">
              <h2 className={heading}>{original.title || "Untitled"}</h2>
              {original.summary ? <p className={cn("m-0 pt-3 text-sm", notion.label)}>{original.summary}</p> : null}
              <div className={cn("pt-4", prose)}>
                {/* The reader view keeps its first text, so a restore needs a new one. */}
                <HelpArticleBody key={String(original.updatedAt)} content={original.content ?? null} headings={[]} />
              </div>
            </div>
          </section>
        ) : null}

        <section aria-label={`${language.english} translation`} className={column}>
          {columnHeading(locale, `${language.name} · ${translation.save === "saving" ? "Saving…" : translation.status === "published" ? "Published" : "Draft"}`)}
          <div {...direction}>
            <EditableTitle
              value={translation.title}
              onChange={translation.setTitle}
              onEnter={() => void translation.flush()}
              onFocusChange={(next) => {
                if (!next) void translation.flush();
              }}
              autoFocus={!record.title}
              className={cn(heading, notion.text)}
            />
            <TextareaAutosize
              value={translation.summary}
              onChange={(event) => translation.setSummary(event.target.value.replace(/\s*\n\s*/g, " "))}
              onBlur={() => void translation.flush()}
              aria-label="Summary"
              placeholder="Summary"
              maxLength={300}
              minRows={1}
              className={cn(
                "w-full resize-none overflow-hidden border-0 bg-transparent pt-3 text-sm outline-none placeholder:text-[#C7C6C4] dark:placeholder:text-[#5A5A5A]",
                notion.label,
              )}
            />
            <div
              className={cn("pt-4", prose)}
              onFocus={() => setFocused(true)}
              onBlur={(event) => {
                if (event.currentTarget.contains(event.relatedTarget as Node)) return;
                setFocused(false);
                void translation.flush();
              }}
            >
              <FeedEditor
                initialContent={record.content}
                placeholder="Press / for commands"
                mentionSuggestions={mentions}
                onImageUpload={upload}
                onUpdate={translation.setContent}
              />
            </div>
          </div>
          <div className="pt-2.5">
            <EditFooter
              status={translation.save}
              problem={translation.status === "published" && !translation.title.trim() ? "A published translation needs a title" : null}
              editing={focused}
              editingTitle={false}
              onRetry={() => void translation.flush()}
            />
          </div>
        </section>
      </div>
    </div>
  );

  return <>{children({ bar, page })}</>;
}
