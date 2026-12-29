"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { POST_TITLE_MIN_LENGTH } from "@/hooks/postSubmitGuard";

/** Longest title the API accepts. */
const POST_TITLE_MAX_LENGTH = 100;

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Draft = { title?: string; content?: string };

/** Typing pauses this long before a save goes out. */
const SAVE_DELAY = 800;

/** Why a title can't be saved yet, or null. */
function titleProblem(title: string) {
  if (title.length < POST_TITLE_MIN_LENGTH) return `Titles need at least ${POST_TITLE_MIN_LENGTH} characters`;
  if (title.length > POST_TITLE_MAX_LENGTH) return `Titles can be up to ${POST_TITLE_MAX_LENGTH} characters`;
  return null;
}

/**
 * Saves the request's title and description as you type. Changes wait for a short pause,
 * go out one save at a time, and the description is always stored as markdown.
 */
export function usePostAutosave({
  postId,
  title,
  content,
  markdown,
}: {
  postId: string;
  title: string;
  content: string;
  /** The stored description is already markdown. */
  markdown: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const saved = useRef({ title, content, markdown });
  const draft = useRef<Draft>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [problem, setProblem] = useState<string | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (inFlight.current) return;

    const next = draft.current;
    const body: { postId: string; title?: string; content?: string; format?: "markdown" } = { postId };
    if (next.title !== undefined) {
      const trimmed = next.title.trim();
      const issue = titleProblem(trimmed);
      setProblem(issue);
      if (!issue && trimmed !== saved.current.title) body.title = trimmed;
    }
    if (next.content !== undefined && (next.content !== saved.current.content || !saved.current.markdown)) {
      body.content = next.content;
      body.format = "markdown";
    }
    if (body.title === undefined && body.content === undefined) {
      draft.current = {};
      return;
    }

    draft.current = {};
    inFlight.current = true;
    let failed = false;
    setStatus("saving");
    try {
      const res = await client.post.update.$post(body);
      if (!res.ok) throw new Error("Couldn't save");
      if (body.title !== undefined) saved.current.title = body.title;
      if (body.content !== undefined) {
        saved.current.content = body.content;
        saved.current.markdown = true;
      }
      setStatus("saved");
      void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] });
      void queryClient.invalidateQueries({ queryKey: ["request-peek"] });
      if (body.title !== undefined) router.refresh();
    } catch {
      // Put the unsent changes back unless newer ones replaced them.
      draft.current = {
        title: draft.current.title ?? (body.title !== undefined ? body.title : undefined),
        content: draft.current.content ?? body.content,
      };
      failed = true;
      setStatus("error");
    } finally {
      inFlight.current = false;
    }

    // Changes typed during the save go out next. After a failure, wait for Retry or more typing.
    if (!failed && (draft.current.title !== undefined || draft.current.content !== undefined)) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), SAVE_DELAY);
    }
  }, [postId, queryClient, router]);

  const queue = useCallback(
    (change: Draft) => {
      draft.current = { ...draft.current, ...change };
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), SAVE_DELAY);
    },
    [flush],
  );

  // Leaving the page: send what's left, and warn while a save can still be lost.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const dirty =
        inFlight.current || draft.current.title !== undefined || draft.current.content !== undefined;
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  return { status, problem, queue, flush };
}
