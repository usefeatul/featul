"use client";

import React from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { getSlugFromPath, requestsBase } from "@/config/nav";
import { buildRequestsUrl } from "@/utils/request";
import { useFilterBarVisibility } from "@/hooks/useFilterBarVisibility";
import { useRequestFilterLabels } from "@/hooks/useRequestFilterLabels";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import {
  buildRoadmapUrl,
  parseRoadmapFiltersFromSearchParams,
} from "@/utils/roadmap/url";
import { getRequestStatusLabel } from "@/constants/request/filters";
import { SORT_OPTIONS } from "@/types/sort";

export type ActiveFilterItem = {
  key: string;
  label: string;
  onRemove: () => void;
};

export type ActiveFilterKind =
  | "search"
  | "status"
  | "board"
  | "tag"
  | "author"
  | "sort";

/** One kind of filter with everything picked for it, e.g. "Boards is any of Features, Bugs". */
export type ActiveFilterGroup = {
  key: ActiveFilterKind;
  field: string;
  operator: string;
  values: string[];
  onRemove: () => void;
};

type ListKey = "status" | "board" | "tag" | "author";

const LIST_FIELDS: Record<ListKey, string> = {
  status: "Status",
  board: "Boards",
  tag: "Tags",
  author: "Author",
};

/** Active request/roadmap filters, per value and per kind. Remove updates the URL without scrolling. */
export function useActivePageFilters() {
  const pathname = usePathname() || "/";
  const sp = useSearchParams();
  const router = useRouter();
  const slug = React.useMemo(() => getSlugFromPath(pathname), [pathname]);
  const isRoadmapPage = pathname.includes("/roadmap");
  const isRequestsPage =
    pathname.includes("/requests") ||
    pathname === `/workspaces/${slug}` ||
    pathname === `/workspaces/${slug}/`;

  const requestFilters = React.useMemo(
    () => parseRequestFiltersFromSearchParams(sp),
    [sp],
  );
  const roadmapFilters = React.useMemo(
    () => parseRoadmapFiltersFromSearchParams(sp),
    [sp],
  );

  const lists = React.useMemo(
    (): Record<ListKey, string[]> => ({
      status: isRoadmapPage ? [] : requestFilters.status,
      board: isRoadmapPage ? roadmapFilters.board : requestFilters.board,
      tag: isRoadmapPage ? roadmapFilters.tag : requestFilters.tag,
      author: isRoadmapPage ? [] : requestFilters.author,
    }),
    [isRoadmapPage, requestFilters, roadmapFilters],
  );
  const order = isRoadmapPage ? roadmapFilters.order : requestFilters.order;
  const search = isRoadmapPage ? roadmapFilters.search : requestFilters.search;
  const hasSort = order !== "newest";

  const count =
    lists.status.length +
    lists.board.length +
    lists.tag.length +
    lists.author.length +
    (hasSort ? 1 : 0) +
    (search ? 1 : 0);
  const hasAnyFilters = count > 0;
  const isVisible = hasAnyFilters && (isRoadmapPage || isRequestsPage);

  const { handleClearAll } = useFilterBarVisibility({
    hasAnyFilters,
    buildClearAllHref: () =>
      isRoadmapPage ? `/workspaces/${slug}/roadmap` : requestsBase(slug),
  });

  const { boardsBySlug, tagsBySlug } = useRequestFilterLabels(slug);
  const { members } = useTeamMembers(slug, lists.author.length > 0);

  const pushFilterUrl = React.useCallback(
    (
      overrides: Partial<{
        status: string[];
        board: string[];
        tag: string[];
        author: string[];
        order: string;
        search: string;
      }>,
    ) => {
      const href = isRoadmapPage
        ? buildRoadmapUrl(slug, sp, overrides)
        : buildRequestsUrl(slug, sp, overrides);
      React.startTransition(() => router.push(href, { scroll: false }));
    },
    [isRoadmapPage, router, slug, sp],
  );

  /** Applies `overrides`, or leaves the filtered view once `removed` was all there was. */
  const remove = React.useCallback(
    (removed: number, overrides: Parameters<typeof pushFilterUrl>[0]) => {
      if (removed >= count) {
        handleClearAll();
        return;
      }
      pushFilterUrl(overrides);
    },
    [count, handleClearAll, pushFilterUrl],
  );

  const labelFor = React.useCallback(
    (key: ListKey, value: string) => {
      if (key === "status") return getRequestStatusLabel(value);
      if (key === "board") return boardsBySlug[value] || value;
      if (key === "tag") return tagsBySlug[value] || value;
      return members.find((member) => member.userId === value)?.name || "Member";
    },
    [boardsBySlug, members, tagsBySlug],
  );

  const sortLabel =
    SORT_OPTIONS.find((option) => option.value === order)?.label || order;

  const items = React.useMemo((): ActiveFilterItem[] => {
    const list: ActiveFilterItem[] = [];
    if (search) {
      list.push({
        key: "search",
        label: search,
        onRemove: () => remove(1, { search: "" }),
      });
    }
    for (const key of ["status", "board", "tag", "author"] as const) {
      for (const value of lists[key]) {
        list.push({
          key: `${key}-${value}`,
          label: labelFor(key, value),
          onRemove: () =>
            remove(1, { [key]: lists[key].filter((item) => item !== value) }),
        });
      }
    }
    if (hasSort) {
      list.push({
        key: `order-${order}`,
        label: sortLabel,
        onRemove: () => remove(1, { order: "newest" }),
      });
    }
    return list;
  }, [hasSort, labelFor, lists, order, remove, search, sortLabel]);

  const groups = React.useMemo((): ActiveFilterGroup[] => {
    const list: ActiveFilterGroup[] = [];
    if (search) {
      list.push({
        key: "search",
        field: "Search",
        operator: "contains",
        values: [search],
        onRemove: () => remove(1, { search: "" }),
      });
    }
    for (const key of ["status", "board", "tag", "author"] as const) {
      const values = lists[key];
      if (values.length === 0) continue;
      list.push({
        key,
        field: LIST_FIELDS[key],
        operator: values.length > 1 ? "is any of" : "is",
        values: values.map((value) => labelFor(key, value)),
        onRemove: () => remove(values.length, { [key]: [] }),
      });
    }
    if (hasSort) {
      list.push({
        key: "sort",
        field: "Sort",
        operator: "by",
        values: [sortLabel],
        onRemove: () => remove(1, { order: "newest" }),
      });
    }
    return list;
  }, [hasSort, labelFor, lists, remove, search, sortLabel]);

  const preview = items
    .slice(0, 2)
    .map((item) => item.label)
    .join(" · ");

  return {
    isVisible,
    count,
    items,
    groups,
    preview,
    handleClearAll,
  };
}
