"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { HelpChangelogPost } from "@featul/api/help/changelog-links";
import { expectOk } from "./useHelpTree";

const postsKey = (slug: string, articleId: string) => ["help-article-changelog-posts", slug, articleId] as const;

/** Changelog drafts to link the article from, and the published posts that link it already. */
export function useHelpChangelogPosts(slug: string, articleId: string, enabled: boolean) {
  return useQuery<HelpChangelogPost[]>({
    queryKey: postsKey(slug, articleId),
    queryFn: async () => {
      const res = await client.help.articleChangelogPosts.$get({ slug, articleId });
      await expectOk(res, "Couldn't load changelog posts");
      return ((await res.json()) as { posts: HelpChangelogPost[] }).posts;
    },
    enabled,
    staleTime: 30_000,
  });
}

/** Adds a link to the article to the end of a draft; the draft's row then says it links it. */
export function useLinkFromChangelogDraft(slug: string, articleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ entryId, href }: { entryId: string; href: string }) => {
      const res = await client.help.articleChangelogLink.$post({ slug, articleId, entryId, href });
      await expectOk(res, "Couldn't add the link");
      return (await res.json()) as { linked: boolean };
    },
    onSuccess: (_result, { entryId }) => {
      queryClient.setQueryData<HelpChangelogPost[]>(postsKey(slug, articleId), (posts) =>
        posts?.map((post) => (post.id === entryId ? { ...post, linksIt: true } : post)),
      );
    },
  });
}
