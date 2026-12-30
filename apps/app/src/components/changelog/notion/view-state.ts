"use client";

import { startTransition, useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getSlugFromPath } from "@/config/nav";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { parseChangelogView } from "@/lib/changelog/view";
import { useFilterPopover } from "@/lib/filter/store";

type ViewKey = "status" | "tag" | "author" | "sort";

/** The changelog table's filters and sort, kept in the URL, and whether the column names show their menus. */
export function useChangelogViewState() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const slug = getSlugFromPath(pathname);
  const [mode, setMode] = useFilterPopover("changelog-column-filters");
  const view = useMemo(() => parseChangelogView(Object.fromEntries(searchParams)), [searchParams]);

  const setView = useCallback(
    (changes: Partial<Record<ViewKey, string | undefined>>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      params.delete("page");
      params.delete(REQUEST_PEEK_PARAM);
      const query = params.toString();
      startTransition(() =>
        router.push(`/workspaces/${slug}/changelog${query ? `?${query}` : ""}`, { scroll: false }),
      );
    },
    [router, searchParams, slug],
  );

  return {
    slug,
    view,
    mode,
    toggleMode: () => setMode(!mode),
    isFiltering: Boolean(view.status || view.tag || view.author),
    setView,
    clearAll: () => setView({ status: undefined, tag: undefined, author: undefined }),
  };
}
