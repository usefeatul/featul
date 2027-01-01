"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { helpLocale } from "@featul/api/help/locales";
import type { JSONContent } from "@featul/editor";
import type { SaveStatus } from "@/components/requests/page/autosave";
import { hasText, trackArticleSave } from "./useArticleEditor";
import { helpVersionsKey } from "./useHelpVersions";

const SAVE_DELAY = 1200;

export type HelpTranslationRecord = {
  locale: string;
  title: string;
  summary: string | null;
  content: JSONContent;
  status: "draft" | "published";
  outdated: boolean;
  slug: string | null;
  updatedAt: string | Date;
};

export function helpTranslationKey(workspaceSlug: string, articleId: string, locale: string) {
  return ["help-translation", workspaceSlug, articleId, locale] as const;
}

type Draft = { title?: true; summary?: true; content?: true; status?: true; upToDate?: true };

/** A translation as it is being written: saved after a pause, like the article itself. */
export function useTranslationEditor({
  workspaceSlug,
  articleId,
  record,
  onChanged,
}: {
  workspaceSlug: string;
  articleId: string;
  record: HelpTranslationRecord;
  /** Its state changed, for the lists that show it. */
  onChanged: (translation: HelpTranslationRecord) => void;
}) {
  const queryClient = useQueryClient();
  const { locale } = record;
  const [title, setTitleState] = useState(record.title);
  const [summary, setSummaryState] = useState(record.summary ?? "");
  const [status, setStatusState] = useState(record.status);
  const [outdated, setOutdated] = useState(record.outdated);
  const [updatedAt, setUpdatedAt] = useState(record.updatedAt);
  const [save, setSave] = useState<SaveStatus>("idle");

  const values = useRef({ title: record.title, summary: record.summary ?? "", content: record.content, status: record.status });
  const draft = useRef<Draft>({});
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discarded = useRef(false);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  const send = useCallback(
    async (changes: Draft, publishedBefore: "draft" | "published") => {
      if (discarded.current) return;
      const now = values.current;
      // A published translation keeps its last title and text while they are being replaced.
      const live = now.status === "published";
      setSave("saving");
      try {
        const res = await client.help.translationUpdate.$post({
          slug: workspaceSlug,
          articleId,
          locale: locale as never,
          ...(changes.title && (!live || now.title.trim()) ? { title: now.title.trim() } : {}),
          ...(changes.summary ? { summary: now.summary.trim() || null } : {}),
          ...(changes.content && (!live || hasText(now.content)) ? { content: now.content as never } : {}),
          ...(changes.status ? { status: now.status } : {}),
          ...(changes.upToDate ? { upToDate: true as const } : {}),
        });
        const { translation } = (await res.json()) as { translation: HelpTranslationRecord };
        setOutdated(translation.outdated);
        setUpdatedAt(translation.updatedAt);
        setSave("saved");
        onChangedRef.current(translation);
        void queryClient.invalidateQueries({ queryKey: helpVersionsKey(workspaceSlug, articleId) });
      } catch (error) {
        setSave("error");
        toast.error(error instanceof Error && error.message ? error.message : "Couldn't save the translation");
        const { status: publishing, ...rest } = changes;
        if (publishing) {
          values.current.status = publishedBefore;
          setStatusState(publishedBefore);
        }
        draft.current = { ...rest, ...draft.current };
      }
    },
    [workspaceSlug, articleId, locale, queryClient],
  );

  const flush = useCallback(
    (publishedBefore: "draft" | "published" = values.current.status) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const changes = draft.current;
      if (discarded.current || Object.keys(changes).length === 0) return chain.current;
      draft.current = {};
      waiting.current += 1;
      chain.current = chain.current
        .then(() => send(changes, publishedBefore))
        .finally(() => {
          waiting.current -= 1;
        });
      trackArticleSave(`${articleId}:${locale}`, chain.current);
      return chain.current;
    },
    [send, articleId, locale],
  );

  const queue = useCallback(
    (field: keyof Draft, delay = true) => {
      draft.current = { ...draft.current, [field]: true };
      if (timer.current) clearTimeout(timer.current);
      timer.current = delay ? setTimeout(() => void flush(), SAVE_DELAY) : null;
    },
    [flush],
  );

  const setTitle = useCallback(
    (next: string) => {
      values.current.title = next;
      setTitleState(next);
      queue("title");
    },
    [queue],
  );

  const setSummary = useCallback(
    (next: string) => {
      values.current.summary = next;
      setSummaryState(next);
      queue("summary");
    },
    [queue],
  );

  const setContent = useCallback(
    (next: JSONContent) => {
      values.current.content = next;
      queue("content");
    },
    [queue],
  );

  const setStatus = useCallback(
    (next: "draft" | "published") => {
      const before = values.current.status;
      if (next === before) return;
      if (next === "published") {
        const name = helpLocale(locale).english;
        if (!values.current.title.trim()) return void toast.error(`Give the ${name} article a title first`);
        if (!hasText(values.current.content)) return void toast.error(`Write the ${name} text first`);
        // Whatever is on screen is what goes out.
        draft.current = { ...draft.current, title: true, summary: true, content: true };
      }
      values.current.status = next;
      setStatusState(next);
      queue("status", false);
      void flush(before);
    },
    [queue, flush, locale],
  );

  const markUpToDate = useCallback(() => {
    setOutdated(false);
    queue("upToDate", false);
    void flush();
  }, [queue, flush]);

  /** Deleted: nothing more should be written to it. */
  const discard = useCallback(() => {
    discarded.current = true;
    draft.current = {};
  }, []);

  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (waiting.current > 0 || Object.keys(draft.current).length > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flushRef.current();
    };
  }, []);

  /** The text as it stands now, saved or not. */
  const getContent = useCallback(() => values.current.content, []);

  return {
    title,
    setTitle,
    summary,
    setSummary,
    setContent,
    getContent,
    status,
    setStatus,
    outdated,
    markUpToDate,
    updatedAt,
    save,
    flush,
    discard,
  };
}
