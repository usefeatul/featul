"use client";

import { useSearchParams } from "next/navigation";
import { create } from "zustand";
import type { HelpAskSource } from "@featul/api/help/ask";
import type { HelpPassage } from "@featul/api/help/passage";
import { HELP_ORIGINAL_LOCALE } from "@featul/api/help/locales";
import { canPeek } from "@/hooks/useRequestPeek";

/** The article open in the help center's side peek, and its language, kept in the address. */
export const HELP_ARTICLE_PARAM = "article";
export const HELP_LANGUAGE_PARAM = "lang";

function urlWith(slug: string | null, locale?: string) {
  const params = new URLSearchParams(window.location.search);
  if (slug) params.set(HELP_ARTICLE_PARAM, slug);
  else params.delete(HELP_ARTICLE_PARAM);
  if (slug && locale && locale !== HELP_ORIGINAL_LOCALE) params.set(HELP_LANGUAGE_PARAM, locale);
  else params.delete(HELP_LANGUAGE_PARAM);
  const query = params.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

/** Opens that article (and language) in the peek. Going from one article to the next replaces the entry, so Back leaves the peek. */
export function openHelpArticle(slug: string, locale?: string) {
  const current = new URLSearchParams(window.location.search).get(HELP_ARTICLE_PARAM);
  const url = urlWith(slug, locale);
  if (current) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

/** Shuts the peek, and forgets the answer it was opened from. */
export function closeHelpArticle() {
  if (new URLSearchParams(window.location.search).has(HELP_ARTICLE_PARAM)) window.history.replaceState(null, "", urlWith(null));
  useHelpAnswerTrail.getState().setTrail(null);
}

/**
 * The article open in the side peek, in `?article=` (and `&lang=` for a translation) so a
 * refresh or a shared link reopens it. Changes go through history, so the page never reloads.
 */
export function useHelpArticlePeek() {
  const searchParams = useSearchParams();
  const slug = searchParams.get(HELP_ARTICLE_PARAM);
  const locale = searchParams.get(HELP_LANGUAGE_PARAM) ?? HELP_ORIGINAL_LOCALE;
  return { slug, locale, open: openHelpArticle, close: closeHelpArticle };
}

/** Opens the article in the side peek when there is room for it; false means follow the link. */
export function openHelpArticleInPeek(slug: string, event?: React.MouseEvent) {
  if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return false;
  if (!canPeek()) return false;
  event?.preventDefault();
  openHelpArticle(slug);
  return true;
}

/** The Ask AI answer an article was opened from, so the peek can show it and lead back to it. */
export type HelpAnswerTrail = {
  question: string;
  answer: string;
  /** Every article the answer read, numbered as it cites them. */
  sources: HelpAskSource[];
  /** The ones it cites, with their numbers, in the order the dots step through them. */
  cited: Array<{ id: string; slug: string; title: string; number: number }>;
  passages: Record<string, HelpPassage>;
};

type TrailState = {
  trail: HelpAnswerTrail | null;
  setTrail: (trail: HelpAnswerTrail | null) => void;
  /** Set by "Back to the answer": the question whose answer the Ask AI peek should reopen on. */
  reopen: string | null;
  setReopen: (question: string | null) => void;
  /** Whether the answer card at the foot of the peek is unfolded; kept while stepping through sources. */
  unfolded: boolean;
  setUnfolded: (unfolded: boolean) => void;
};

export const useHelpAnswerTrail = create<TrailState>((set) => ({
  trail: null,
  setTrail: (trail) => set({ trail, unfolded: false }),
  reopen: null,
  setReopen: (reopen) => set({ reopen }),
  unfolded: false,
  setUnfolded: (unfolded) => set({ unfolded }),
}));
