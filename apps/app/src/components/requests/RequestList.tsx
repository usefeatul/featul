"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { LoaderIcon } from "@/components/global/icons";
import { Button } from "@featul/ui/components/button";
import { useInfiniteRequests } from "@/hooks/useInfiniteRequests";
import { useSession } from "@featul/auth/client";
import RequestItem from "./RequestItem";
import RequestGroupHeader from "./RequestGroupHeader";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { REQUEST_GROUP_ORDER, type RequestGroupStatus } from "@/lib/request/statuses";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import type { RequestItemData } from "@/types/request";
import EmptyRequests from "./EmptyRequests";
import { BulkStatusPicker } from "@/components/selection/BulkStatusPicker";
import { SelectableListShell } from "@/components/selection/SelectableListShell";
import { useBulkDeleteRequests } from "@/hooks/useBulkDeleteList";
import { useBulkStatusUpdate } from "@/hooks/useBulkStatusUpdate";
import { useSelectableList } from "@/hooks/useSelectableList";
import { useRequestDragSelection } from "@/hooks/useRequestDragSelection";
import { REQUEST_PEEK_PARAM, useRequestPeek } from "@/hooks/useRequestPeek";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchRequestPage, type RequestPageData } from "@/lib/request/page-cache";
import RequestPeek from "./page/RequestPeek";
import type { RoadmapStatus } from "@/lib/roadmap";

interface RequestListProps {
  items: RequestItemData[];
  workspaceSlug: string;
  linkBase?: string;
  initialTotalCount?: number;
  initialOffset?: number;
  variant?: "workspace" | "requests";
  initialIsSelecting?: boolean;
  initialSelectedIds?: string[];
  /** Matching posts per status, including those not loaded yet. */
  statusTotals?: Record<string, number>;
  /** The request in `?peek=`, loaded with the page so a refresh shows it at once. */
  initialPeek?: { slug: string; data: RequestPageData };
}

const groupOf = (item: RequestItemData) =>
  normalizeRoadmapStatus(item.roadmapStatus) as RequestGroupStatus;

/** Server totals, moved along by what has since changed status or been deleted here. */
function useGroupCounts(
  totals: Record<string, number>,
  source: RequestItemData[],
  listItems: RequestItemData[],
) {
  const seen = useRef({ source, statuses: new Map<string, RequestGroupStatus>() });
  return useMemo(() => {
    if (seen.current.source !== source) {
      seen.current = { source, statuses: new Map() };
    }
    const { statuses } = seen.current;
    const counts: Record<string, number> = { ...totals };
    for (const item of listItems) {
      if (!statuses.has(item.id)) statuses.set(item.id, groupOf(item));
      const status = groupOf(item);
      counts[status] = (counts[status] ?? 0) + 1;
    }
    for (const status of statuses.values()) {
      counts[status] = (counts[status] ?? 0) - 1;
    }
    return counts;
  }, [totals, source, listItems]);
}

function RequestListBase(props: RequestListProps) {
  const {
    items,
    workspaceSlug,
    linkBase,
    initialTotalCount,
    initialOffset = items.length,
    variant = "requests",
    initialIsSelecting,
    initialSelectedIds,
    statusTotals = {},
    initialPeek,
  } = props;
  const { listItems, setListItems, source, sentinelRef, hasMore, isLoading, error, loadMore } = useInfiniteRequests({
    items,
    workspaceSlug,
    initialOffset,
    initialTotalCount: initialTotalCount ?? items.length,
    variant,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const listKey = workspaceSlug;
  const counts = useGroupCounts(statusTotals, source, listItems);
  // Sorting is stable, so each group keeps the order the server sent.
  const orderedItems = useMemo(
    () =>
      [...listItems].sort(
        (a, b) => REQUEST_GROUP_ORDER.indexOf(groupOf(a)) - REQUEST_GROUP_ORDER.indexOf(groupOf(b)),
      ),
    [listItems],
  );
  const itemIds = useMemo(() => orderedItems.map((item) => item.id), [orderedItems]);
  const { data: session } = useSession();
  const { peekSlug, openPeek, closePeek } = useRequestPeek();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const listQuery = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(REQUEST_PEEK_PARAM);
    return params.toString();
  }, [searchParams]);
  const prefetchRequest = useCallback(
    (slug: string) => void prefetchRequestPage(queryClient, workspaceSlug, slug, listQuery),
    [queryClient, workspaceSlug, listQuery],
  );
  const peekIndex = peekSlug ? orderedItems.findIndex((item) => item.slug === peekSlug) : -1;
  const peekItem = peekIndex >= 0 ? orderedItems[peekIndex] : undefined;
  const peekPosition = peekItem
    ? (() => {
        const status = groupOf(peekItem);
        const place = orderedItems.slice(0, peekIndex + 1).filter((item) => groupOf(item) === status).length;
        return `${place} of ${counts[status] ?? place} in ${status.charAt(0).toUpperCase()}${status.slice(1)}`;
      })()
    : undefined;
  // Keep the peek's place in the list as it moves, so a status change doesn't lose it.
  const handlePeekStatus = useCallback(
    (postId: string, status: RoadmapStatus) =>
      setListItems((current) =>
        current.map((item) => (item.id === postId ? { ...item, roadmapStatus: status } : item)),
      ),
    [setListItems],
  );
  const [newPostStatus, setNewPostStatus] = useState<RequestGroupStatus | null>(null);

  const { isPending, isRefetching, handleBulkDelete } = useBulkDeleteRequests({
    workspaceSlug,
    listKey,
    listItems,
    initialTotalCount,
    onItemsChange: setListItems,
    onComplete: () => setConfirmOpen(false),
  });

  const { isPending: isStatusPending, handleBulkStatus } = useBulkStatusUpdate({
    listKey,
    listItems,
    workspaceSlug,
    onItemsChange: setListItems,
  });

  const isBusy = isPending || isStatusPending;

  const selection = useSelectableList({
    listKey,
    itemIds,
    initialIsSelecting,
    initialSelectedIds,
    isPending: isBusy,
    confirmOpen,
    setConfirmOpen,
  });
  const dragSelection = useRequestDragSelection({
    enabled: selection.isSelectingForRender && !isBusy && !confirmOpen,
    selectedIds: selection.selectedIdsSet,
    itemIds,
    setRangeSelected: selection.setRangeSelected,
  });

  if (listItems.length === 0) {
    if (isRefetching) {
      return null;
    }
    return <EmptyRequests workspaceSlug={workspaceSlug} />;
  }

  return (
    <SelectableListShell
      variant="plain"
      className="w-full"
      wrapList={false}
      toolbarClassName="px-4 sm:px-6"
      isPending={isBusy}
      selection={selection}
      confirmOpen={confirmOpen}
      setConfirmOpen={setConfirmOpen}
      handleBulkDelete={handleBulkDelete}
      itemLabel="post"
      emptySelectionHint="Click or drag rows to select"
      deleteDescription="This action cannot be undone. Comments, votes, and activity for these posts will be removed."
      totalCount={listItems.length}
      extraActions={
        <BulkStatusPicker
          disabled={selection.selectedCount === 0}
          isPending={isStatusPending}
          onSelect={handleBulkStatus}
        />
      }
    >
      <ul
        className="m-0 min-w-0 list-none p-0"
        {...dragSelection}
      >
        {orderedItems.map((item, index) => {
          const status = groupOf(item);
          const previous = orderedItems[index - 1];
          return (
            <React.Fragment key={item.id}>
              {!previous || groupOf(previous) !== status ? (
                <RequestGroupHeader
                  status={status}
                  count={counts[status] ?? 0}
                  onAdd={
                    session?.user && !selection.isSelectingForRender
                      ? () => setNewPostStatus(status)
                      : undefined
                  }
                />
              ) : null}
              <RequestItem
                item={item}
                selectionIndex={index}
                workspaceSlug={workspaceSlug}
                linkBase={linkBase}
                disableLink={selection.isSelectingForRender}
                onOpen={openPeek}
                onIntent={prefetchRequest}
                isPeeked={item.slug === peekSlug}
                {...selection.getItemSelectionProps(item.id, index)}
              />
            </React.Fragment>
          );
        })}
      </ul>
      <div
        ref={sentinelRef}
        className={hasMore || error ? "flex h-10 items-center justify-center px-4" : "h-px"}
        aria-live="polite"
        aria-busy={isLoading}
      >
        {error ? (
          <Button variant="plain" size="sm" onClick={() => void loadMore()} aria-label="Loading failed. Retry loading requests">
            Try again
          </Button>
        ) : isLoading ? (
          <span role="status" className="text-accent">
            <LoaderIcon className="size-5" size={20} />
            <span className="sr-only">Loading requests</span>
          </span>
        ) : null}
      </div>
      {peekSlug ? (
        <RequestPeek
          workspaceSlug={workspaceSlug}
          slug={peekSlug}
          prevSlug={peekIndex > 0 ? orderedItems[peekIndex - 1]?.slug : undefined}
          position={peekPosition}
          nextSlug={peekIndex >= 0 ? orderedItems[peekIndex + 1]?.slug : undefined}
          onOpen={openPeek}
          onClose={closePeek}
          onStatusChange={handlePeekStatus}
          initialPeek={initialPeek}
          item={peekItem}
        />
      ) : null}
      {newPostStatus ? (
        <CreatePostModal
          open
          onOpenChange={(open) => {
            if (!open) setNewPostStatus(null);
          }}
          workspaceSlug={workspaceSlug}
          user={session?.user}
          initialStatus={newPostStatus}
        />
      ) : null}
    </SelectableListShell>
  );
}

export default React.memo(RequestListBase);
