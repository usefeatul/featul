"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { loadPortalIdeas } from "@/lib/portal-ideas.actions";
import type { RequestItemData } from "@/types/request";

/** Where the extra pages of this exact list are kept, so going back to it finds them again. */
function memoryKey(path: string, query: string) {
  return `portal-ideas:${path}?${query}`;
}

export type IdeaPages = ReturnType<typeof useIdeaPages>;

/**
 * The pages of the feedback list after the first: fetched as the end comes into view, and kept
 * for the session so coming back to the same list finds them again.
 */
export function useIdeaPages({
  workspaceSlug,
  items,
  totalCount,
  page,
  pageSize,
  board,
}: {
  workspaceSlug: string;
  items: RequestItemData[];
  totalCount: number;
  page: number;
  pageSize: number;
  board?: string;
}) {
  const pathname = usePathname() || "/";
  const search = useSearchParams();
  const query = search.toString();
  const order = (["newest", "oldest"].includes(String(search.get("order"))) ? search.get("order") : "likes") as
    | "likes"
    | "newest"
    | "oldest";
  const searchQuery = search.get("search") || "";
  const status = search.get("status") || undefined;

  const key = memoryKey(pathname, query);
  const [more, setMore] = React.useState<RequestItemData[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  // The server ran out before the count said it would (ideas removed meanwhile).
  const [ended, setEnded] = React.useState(false);
  const loadingRef = React.useRef(false);

  // A new list (another filter, or fresh data) starts from its first page, or from what was
  // loaded before when coming back to it.
  React.useLayoutEffect(() => {
    let kept: RequestItemData[] = [];
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) kept = JSON.parse(raw) as RequestItemData[];
    } catch {
      kept = [];
    }
    setMore(Array.isArray(kept) ? kept : []);
    setFailed(false);
    setEnded(false);
  }, [key, items]);

  const seen = React.useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const extra = React.useMemo(() => more.filter((i) => !seen.has(i.id)), [more, seen]);
  const shown = items.length + extra.length;
  const offset = (page - 1) * pageSize;
  const hasMore = !ended && offset + shown < totalCount;

  const remember = React.useCallback(
    (list: RequestItemData[]) => {
      try {
        window.sessionStorage.setItem(key, JSON.stringify(list));
      } catch {
        // Storage full or blocked: the list still works, it just won't be kept.
      }
    },
    [key],
  );

  const loadMore = React.useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const nextPage = page + Math.ceil(shown / pageSize);
      const next = await loadPortalIdeas({
        workspaceSlug,
        page: nextPage,
        board: !board || board === "all" ? undefined : board,
        order,
        search: searchQuery || undefined,
        status,
      });
      setMore((current) => {
        const have = new Set(current.map((i) => i.id));
        const merged = [...current, ...next.filter((i) => !have.has(i.id))];
        remember(merged);
        return merged;
      });
      if (next.length === 0) setEnded(true);
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [board, hasMore, order, page, pageSize, remember, searchQuery, shown, status, workspaceSlug]);

  const load = React.useCallback(() => void loadMore(), [loadMore]);
  const retry = React.useCallback(() => {
    setFailed(false);
    void loadMore();
  }, [loadMore]);

  /** A vote on a loaded row, kept with the rest of that page. */
  const updateItem = React.useCallback(
    (id: string, patch: Partial<RequestItemData>) => {
      setMore((current) => {
        if (!current.some((i) => i.id === id)) return current;
        const next = current.map((i) => (i.id === id ? { ...i, ...patch } : i));
        remember(next);
        return next;
      });
    },
    [remember],
  );

  /** A deleted idea leaves the loaded pages too. */
  const removeItem = React.useCallback(
    (id: string) => setMore((current) => current.filter((i) => i.id !== id)),
    [],
  );

  return { extra, hasMore, loading, failed, load, retry, updateItem, removeItem };
}
