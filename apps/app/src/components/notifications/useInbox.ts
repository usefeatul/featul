"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { NotificationItem } from "@/components/subdomain/NotificationsPanel";
import { COMMENT_CREATED_EVENT } from "@/lib/comment/shared";
import {
  fetchMentionsList,
  fetchMentionsUnreadCount,
  mentionsQueryKeys,
  type MentionsView,
} from "@/lib/mentions/query";

/** Which mentions the inbox shows. */
export type InboxFilter = {
  show: "all" | "unread" | "archived";
  requests: boolean;
  changelog: boolean;
};

const FILTER_KEY = "featul_inbox_filter";
const DEFAULT_FILTER: InboxFilter = {
  show: "all",
  requests: true,
  changelog: true,
};

function readFilter(): InboxFilter {
  try {
    const saved = JSON.parse(localStorage.getItem(FILTER_KEY) || "null");
    // Archived is a place you visit, not a setting to come back to.
    return saved
      ? {
          ...DEFAULT_FILTER,
          ...saved,
          show: saved.show === "unread" ? "unread" : "all",
        }
      : DEFAULT_FILTER;
  } catch {
    return DEFAULT_FILTER;
  }
}

/** This workspace's unread count for the sidebar row, kept fresh while the app is open. */
export function useUnreadMentions(workspaceSlug: string) {
  const queryClient = useQueryClient();
  const { data: unread = 0 } = useQuery({
    queryKey: mentionsQueryKeys.count(workspaceSlug),
    queryFn: () => fetchMentionsUnreadCount(workspaceSlug),
    enabled: Boolean(workspaceSlug),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });

  React.useEffect(() => {
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: mentionsQueryKeys.all });
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener(COMMENT_CREATED_EVENT, refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener(COMMENT_CREATED_EVENT, refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [queryClient]);

  return unread;
}

/** This workspace's list, its filter and what can be done to each notification. */
export function useInbox(workspaceSlug: string, open: boolean) {
  const queryClient = useQueryClient();
  const [filter, setFilterState] = React.useState<InboxFilter>(DEFAULT_FILTER);
  React.useEffect(() => setFilterState(readFilter()), []);

  const setFilter = React.useCallback((next: InboxFilter) => {
    setFilterState(next);
    try {
      localStorage.setItem(FILTER_KEY, JSON.stringify(next));
    } catch {
      // Private mode: the filter just won't be remembered.
    }
  }, []);

  const view: MentionsView = filter.show === "archived" ? "archived" : "inbox";
  const listKey = React.useMemo(
    () => mentionsQueryKeys.view(workspaceSlug, view),
    [workspaceSlug, view],
  );
  const countKey = React.useMemo(
    () => mentionsQueryKeys.count(workspaceSlug),
    [workspaceSlug],
  );
  const { data = [], isLoading } = useQuery({
    queryKey: listKey,
    queryFn: () => fetchMentionsList(workspaceSlug, view),
    enabled: open && Boolean(workspaceSlug),
    staleTime: 0,
  });

  const items = React.useMemo(
    () =>
      data.filter((item) => {
        if (item.type === "changelog" ? !filter.changelog : !filter.requests)
          return false;
        if (filter.show === "unread" && item.isRead) return false;
        return true;
      }),
    [data, filter],
  );

  /** Changes the cached list and count now, and puts them back if the server says no. */
  const optimistic = React.useCallback(
    async (
      update: (list: NotificationItem[]) => NotificationItem[],
      unreadDelta: number,
      request: () => Promise<{ ok: boolean; status: number }>,
    ) => {
      const previous = queryClient.getQueryData<NotificationItem[]>(listKey);
      const previousUnread = queryClient.getQueryData<number>(
        countKey,
      );
      queryClient.setQueryData<NotificationItem[]>(listKey, (list) =>
        update(list ?? []),
      );
      if (unreadDelta) {
        queryClient.setQueryData<number>(countKey, (count) =>
          Math.max(0, (count ?? 0) + unreadDelta),
        );
      }
      try {
        const res = await request();
        if (!res.ok) throw new Error(String(res.status));
      } catch {
        if (previous) queryClient.setQueryData(listKey, previous);
        if (previousUnread !== undefined)
          queryClient.setQueryData(countKey, previousUnread);
        toast.error("Couldn't update the notification");
      } finally {
        void queryClient.invalidateQueries({
          queryKey: countKey,
        });
      }
    },
    [countKey, listKey, queryClient],
  );

  const markRead = React.useCallback(
    (item: NotificationItem) => {
      if (item.isRead) return;
      void optimistic(
        (list) =>
          list.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
        -1,
        () => client.comment.mentionsMarkRead.$post({ id: item.id }),
      );
    },
    [optimistic],
  );

  const markAllRead = React.useCallback(() => {
    const unread = data.filter((n) => !n.isRead).length;
    if (!unread) return;
    void optimistic(
      (list) => list.map((n) => ({ ...n, isRead: true })),
      -unread,
      () => client.comment.mentionsMarkAllRead.$post({ workspaceSlug }),
    );
  }, [data, optimistic, workspaceSlug]);

  const setArchived = React.useCallback(
    (item: NotificationItem, archived: boolean) => {
      void optimistic(
        (list) => list.filter((n) => n.id !== item.id),
        archived && !item.isRead ? -1 : 0,
        () => client.comment.mentionsArchive.$post({ id: item.id, archived }),
      ).then(() => {
        // The other view gains it.
        void queryClient.invalidateQueries({
          queryKey: mentionsQueryKeys.view(
            workspaceSlug,
            archived ? "archived" : "inbox",
          ),
        });
      });
    },
    [optimistic, queryClient, workspaceSlug],
  );

  const toggleLike = React.useCallback(
    (item: NotificationItem) => {
      if (!item.commentId) return;
      const active = !item.liked;
      void optimistic(
        (list) =>
          list.map((n) =>
            n.id === item.id
              ? {
                  ...n,
                  liked: active,
                  likes: Math.max(0, (n.likes ?? 0) + (active ? 1 : -1)),
                }
              : n,
          ),
        0,
        () =>
          client.comment.react.$post({
            commentId: item.commentId!,
            emoji: "👍",
            active,
          }),
      ).then(() => {
        if (item.postId)
          void queryClient.invalidateQueries({
            queryKey: ["comments", item.postId],
          });
      });
    },
    [optimistic, queryClient],
  );

  return {
    items,
    total: data.length,
    isLoading,
    filter,
    setFilter,
    markRead,
    markAllRead,
    setArchived,
    toggleLike,
  };
}
