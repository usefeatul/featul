"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { JSONContent } from "@featul/editor";
import type { FeedEditorRef } from "@/components/editor/editor";
import type { HelpAdminTree, HelpArticleRecord } from "@/components/help/types";
import type { SaveStatus } from "@/components/requests/page/autosave";
import { expectOk, helpTreeKey, useRefreshHelpTree } from "./useHelpTree";
import { helpVersionsKey } from "./useHelpVersions";
import { PeekLoadError } from "@/lib/peek-load-error";

/** Typing pauses this long before a save goes out. */
const SAVE_DELAY = 1200;

type Draft = {
  title?: true;
  summary?: true;
  content?: true;
  collectionId?: true;
  status?: true;
};

type Values = {
  title: string;
  summary: string;
  content: JSONContent | undefined;
  collectionId: string | null;
  status: "draft" | "published";
};

/** Saves still on their way, so reopening an article waits for them before reading it. */
const pendingSaves = new Map<string, Promise<unknown>>();

export async function waitForArticleSave(articleId: string) {
  await pendingSaves.get(articleId)?.catch(() => undefined);
}

/** Lets whoever reads this key next wait for the save. */
export function trackArticleSave(key: string, save: Promise<unknown>) {
  pendingSaves.set(key, save);
  void save.finally(() => {
    if (pendingSaves.get(key) === save) pendingSaves.delete(key);
  });
}

/** The article as it is saved now, once any save on its way has landed. */
export async function fetchArticleRecord(workspaceSlug: string, articleId: string): Promise<HelpArticleRecord> {
  await waitForArticleSave(articleId);
  const res = await client.help.articlesGetForEdit.$get({ slug: workspaceSlug, articleId });
  if (!res.ok) throw new PeekLoadError("Could not load the article", res.status);
  return ((await res.json()) as { article: HelpArticleRecord }).article;
}

/** Whether there is anything to read in the text: words, or a picture or other block. */
export function hasText(content: JSONContent | undefined): boolean {
  if (!content) return false;
  if (content.type === "text") return Boolean(content.text?.trim());
  if (content.type && !["doc", "paragraph", "heading", "hardBreak"].includes(content.type) && !content.content) {
    return true;
  }
  return Boolean(content.content?.some(hasText));
}

/**
 * The article as it is being written. There is no save button: changes go out after a pause,
 * one save at a time, and leaving sends what's left. A new article is created once it has a
 * finished title, so a half-typed one never becomes a row.
 */
export function useArticleEditor({
  workspaceSlug,
  record,
  initialTitle,
  initialCollectionId,
  onCreated,
}: {
  workspaceSlug: string;
  /** Unset for an article that doesn't exist yet. */
  record?: HelpArticleRecord;
  initialTitle?: string;
  initialCollectionId?: string | null;
  onCreated?: (articleId: string) => void;
}) {
  const queryClient = useQueryClient();
  const refresh = useRefreshHelpTree(workspaceSlug);
  const editorRef = useRef<FeedEditorRef>(null);

  const [id, setId] = useState(record?.id);
  const [title, setTitleState] = useState(record?.title ?? initialTitle ?? "");
  const [summary, setSummaryState] = useState(record?.summary ?? "");
  const [collectionId, setCollectionState] = useState<string | null>(
    record ? record.collectionId : (initialCollectionId ?? null),
  );
  const [status, setStatusState] = useState<"draft" | "published">(record?.status ?? "draft");
  const [slug, setSlug] = useState(record?.slug);
  const [updatedAt, setUpdatedAt] = useState(record?.updatedAt);
  const [save, setSave] = useState<SaveStatus>("idle");
  /** Counts restores, so the text editor starts over with the restored text. */
  const [revision, setRevision] = useState(0);

  // The latest values, for saves that run after a render or after the page has gone.
  const values = useRef<Values>({ title, summary, content: record?.content, collectionId, status });
  const idRef = useRef(record?.id);
  const draft = useRef<Draft>({});
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discarded = useRef(false);
  const mounted = useRef(true);
  const onCreatedRef = useRef(onCreated);
  onCreatedRef.current = onCreated;

  /** Lets the table show what was just written without waiting for it to be fetched again. */
  const patchRow = useCallback(
    (articleId: string, changes: Partial<HelpAdminTree["articles"][number]>) => {
      queryClient.setQueryData<HelpAdminTree>(helpTreeKey(workspaceSlug), (tree) => {
        if (!tree) return tree;
        const current = tree.articles.find((article) => article.id === articleId);
        if (!current) return tree;
        const next = { ...current, ...changes };
        // A new collection puts the article at the end of it, as the server does.
        return {
          ...tree,
          articles:
            next.collectionId === current.collectionId
              ? tree.articles.map((article) => (article.id === articleId ? next : article))
              : [...tree.articles.filter((article) => article.id !== articleId), next],
        };
      });
    },
    [queryClient, workspaceSlug],
  );

  const send = useCallback(
    async (changes: Draft, publishedBefore: "draft" | "published") => {
      if (discarded.current) return;
      const now = values.current;
      const name = now.title.trim();
      const content = now.content as { type: string; content?: unknown[] } | undefined;
      // Nothing to make a row from yet: keep the changes for when there is a title.
      if (!idRef.current && !name) {
        draft.current = { ...changes, ...draft.current };
        return;
      }
      setSave("saving");
      try {
        if (!idRef.current) {
          const res = await client.help.articlesCreate.$post({
            slug: workspaceSlug,
            title: name,
            summary: now.summary.trim() || undefined,
            content: content ?? { type: "doc", content: [] },
            collectionId: now.collectionId,
            status: now.status,
          });
          await expectOk(res, "Couldn't create the article");
          const { article } = (await res.json()) as { article: HelpArticleRecord };
          idRef.current = article.id;
          setId(article.id);
          setSlug(article.slug);
          setUpdatedAt(article.updatedAt);
          if (mounted.current) onCreatedRef.current?.(article.id);
        } else {
          const res = await client.help.articlesUpdate.$post({
            slug: workspaceSlug,
            articleId: idRef.current,
            ...(changes.title && name ? { title: name } : {}),
            ...(changes.summary ? { summary: now.summary.trim() || null } : {}),
            ...(changes.content && content ? { content } : {}),
            ...(changes.collectionId ? { collectionId: now.collectionId } : {}),
            ...(changes.status ? { status: now.status } : {}),
          });
          await expectOk(res, "Couldn't save the article");
          const { article } = (await res.json()) as { article: HelpArticleRecord };
          setSlug(article.slug);
          setUpdatedAt(article.updatedAt);
          patchRow(article.id, {
            title: article.title,
            slug: article.slug,
            summary: article.summary,
            collectionId: article.collectionId,
            status: article.status,
            updatedAt: article.updatedAt,
          });
        }
        setSave("saved");
        void refresh();
        void queryClient.invalidateQueries({ queryKey: helpVersionsKey(workspaceSlug) });
      } catch (error) {
        setSave("error");
        toast.error(error instanceof Error ? error.message : "Couldn't save the article");
        const { status: publishing, ...rest } = changes;
        // Publishing can be refused by the plan's limit: show what the article really is, and
        // send the rest again with the next change.
        if (publishing) {
          values.current.status = publishedBefore;
          setStatusState(publishedBefore);
        }
        draft.current = { ...rest, ...draft.current };
      }
    },
    [workspaceSlug, patchRow, refresh, queryClient],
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
      if (idRef.current) trackArticleSave(idRef.current, chain.current);
      return chain.current;
    },
    [send],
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
      // A new article waits for the title to be finished.
      queue("title", Boolean(idRef.current));
    },
    [queue],
  );

  const setSummary = useCallback(
    (next: string) => {
      values.current.summary = next;
      setSummaryState(next);
      queue("summary", Boolean(idRef.current));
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

  const setCollectionId = useCallback(
    (next: string | null) => {
      values.current.collectionId = next;
      setCollectionState(next);
      queue("collectionId", false);
      if (idRef.current) void flush();
    },
    [queue, flush],
  );

  const setStatus = useCallback(
    (next: "draft" | "published") => {
      const before = values.current.status;
      if (next === before) return;
      if (next === "published") {
        if (!values.current.title.trim()) return void toast.error("Please enter a title");
        const content = editorRef.current?.getContent() ?? values.current.content;
        if (!hasText(content)) return void toast.error("Please add some content");
        values.current.content = content;
      }
      values.current.status = next;
      setStatusState(next);
      queue("status", false);
      void flush(before);
    },
    [queue, flush],
  );

  /** Follows a change made elsewhere, such as the row's menu, without sending it back. */
  const follow = useCallback((next: { status: "draft" | "published"; collectionId: string | null }) => {
    if (!draft.current.status) {
      values.current.status = next.status;
      setStatusState(next.status);
    }
    if (!draft.current.collectionId) {
      values.current.collectionId = next.collectionId;
      setCollectionState(next.collectionId);
    }
  }, []);

  /** The text as it is now, for an editor that is opened again. */
  const getContent = useCallback(() => values.current.content, []);

  /** Takes a restored version as the text, without sending it back. */
  const replace = useCallback(
    (article: HelpArticleRecord) => {
      if (timer.current) clearTimeout(timer.current);
      draft.current = {};
      values.current.title = article.title;
      values.current.summary = article.summary ?? "";
      values.current.content = article.content;
      setTitleState(article.title);
      setSummaryState(article.summary ?? "");
      setUpdatedAt(article.updatedAt);
      setSave("idle");
      setRevision((current) => current + 1);
      patchRow(article.id, { title: article.title, summary: article.summary, updatedAt: article.updatedAt });
      void refresh();
    },
    [patchRow, refresh],
  );

  /** The article is gone: nothing more should be written to it. */
  const discard = useCallback(() => {
    discarded.current = true;
    draft.current = {};
  }, []);

  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    mounted.current = true;
    const warn = (event: BeforeUnloadEvent) => {
      // A new article that never got a title has nothing that could be saved.
      const unsaved = Object.keys(draft.current).length > 0 && Boolean(idRef.current || values.current.title.trim());
      if (waiting.current > 0 || unsaved) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      mounted.current = false;
      void flushRef.current();
    };
  }, []);

  return {
    editorRef,
    id,
    title,
    setTitle,
    summary,
    setSummary,
    setContent,
    collectionId,
    setCollectionId,
    status,
    setStatus,
    slug,
    /** Takes an address the server saved on its own call. */
    keepSlug: (next: string) => {
      setSlug(next);
      if (idRef.current) patchRow(idRef.current, { slug: next });
    },
    updatedAt,
    save,
    flush,
    follow,
    discard,
    revision,
    getContent,
    replace,
  };
}
