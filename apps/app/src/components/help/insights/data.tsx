"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@featul/ui/components/empty-state";
import type { IllustrationName } from "@featul/ui/components/illustration";
import { expectOk } from "@/hooks/useHelpTree";

type Response = { ok: boolean; json: () => Promise<unknown> };

export function insightQuery<T>(slug: string, key: string, load: () => Promise<Response>) {
  return {
    queryKey: ["help-insights", slug, key],
    queryFn: async (): Promise<T> => {
      const res = await load();
      await expectOk(res, "Couldn't load this page");
      return (await res.json()) as T;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  };
}

export function useInsight<T>(slug: string, key: string, load: () => Promise<Response>) {
  return useQuery<T>(insightQuery<T>(slug, key, load));
}

export function Empty(props: React.ComponentProps<typeof EmptyState>) {
  return (
    <div data-page-empty className="flex flex-1 items-center justify-center">
      <EmptyState {...props} className="py-12" />
    </div>
  );
}

/** Said only when the page's data couldn't be read; it otherwise arrives with the page. */
export function failed(query: { error: Error | null }, illustration: IllustrationName) {
  return query.error ? (
    <Empty illustration={illustration} title="Couldn’t load this page" description={query.error.message} />
  ) : null;
}

export const newArticleHref = (slug: string, title: string) =>
  `/workspaces/${slug}/help/new?title=${encodeURIComponent(title)}`;

export const editArticleHref = (slug: string, id: string) => `/workspaces/${slug}/help/${id}/edit`;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** "Dec 28", from a date or a plain UTC day. */
export const shortDay = (value: string) => shortDate.format(new Date(value));

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** How many days ago a UTC day was. */
export const daysSince = (day: string) =>
  Math.round((Date.parse(`${dayOf(new Date())}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);

export const relativeDay = (day: string) => {
  const ago = daysSince(day);
  return ago <= 0 ? "Today" : ago === 1 ? "Yesterday" : shortDay(day);
};
