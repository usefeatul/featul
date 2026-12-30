"use client";

import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { waitForArticleSave } from "./useArticleEditor";

export type HelpVersionSummary = {
  id: string;
  locale: string;
  kind: "created" | "edited" | "published" | "restored";
  title: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  restoredFrom: string | Date | null;
  editorId: string | null;
  editorName: string | null;
  editorImage: string | null;
  /** Lines changed since the version before. */
  added: number;
  removed: number;
};

export type HelpVersion = Omit<HelpVersionSummary, "added" | "removed"> & {
  summary: string | null;
  content: unknown;
};

export function helpVersionsKey(workspaceSlug: string, articleId?: string) {
  return articleId ? (["help-versions", workspaceSlug, articleId] as const) : (["help-versions", workspaceSlug] as const);
}

/** An article's history in one language, newest first. */
export function useHelpVersions(workspaceSlug: string, articleId: string, locale: string) {
  return useQuery<HelpVersionSummary[]>({
    queryKey: [...helpVersionsKey(workspaceSlug, articleId), locale],
    queryFn: async () => {
      // What is still being saved belongs in the list.
      await waitForArticleSave(articleId);
      await waitForArticleSave(`${articleId}:${locale}`);
      const res = await client.help.versions.$get({ slug: workspaceSlug, articleId, locale: locale as never });
      return ((await res.json()) as { versions: HelpVersionSummary[] }).versions;
    },
    staleTime: 0,
  });
}

/** One version in full, with the one before it. */
export function useHelpVersion(workspaceSlug: string, articleId: string, versionId: string | undefined) {
  return useQuery<{ version: HelpVersion; previous: HelpVersion | null }>({
    queryKey: ["help-version", workspaceSlug, articleId, versionId],
    queryFn: async () => {
      const res = await client.help.version.$get({ slug: workspaceSlug, articleId, versionId: versionId! });
      return (await res.json()) as { version: HelpVersion; previous: HelpVersion | null };
    },
    enabled: Boolean(versionId),
    // The newest version still grows while its writer is typing.
    staleTime: 0,
  });
}
