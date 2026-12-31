"use client";

import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { HelpArticleAnalytics, HelpArticleTrends, HelpSeriesDays } from "@featul/api/help/analytics";
import { expectOk } from "./useHelpTree";

export function helpTrendsKey(slug: string) {
  return ["help-article-trends", slug] as const;
}

/** Every article's views over the last 30 days, for the table and the Views property. */
export function useHelpArticleTrends(slug: string) {
  return useQuery<HelpArticleTrends>({
    queryKey: helpTrendsKey(slug),
    queryFn: async () => {
      const res = await client.help.articleTrends.$get({ slug });
      await expectOk(res, "Couldn't load article views");
      return (await res.json()) as HelpArticleTrends;
    },
    staleTime: 60_000,
  });
}

/** One article's views, votes, changes and searches, for its analytics panel. */
export function useHelpArticleAnalytics(slug: string, articleId: string, days: HelpSeriesDays) {
  return useQuery<HelpArticleAnalytics>({
    queryKey: ["help-article-analytics", slug, articleId, days],
    queryFn: async () => {
      const res = await client.help.articleAnalytics.$get({ slug, articleId, days });
      await expectOk(res, "Couldn't load the article's analytics");
      return (await res.json()) as HelpArticleAnalytics;
    },
    staleTime: 60_000,
    // While another range loads, keep this article's numbers rather than flashing empty.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === articleId ? previous : undefined),
  });
}
