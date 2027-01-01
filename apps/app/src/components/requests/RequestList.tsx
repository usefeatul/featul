"use client";

import PeekDoor from "@/components/global/PeekDoor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGroupCounts } from "@/hooks/useGroupCounts";
import { LoaderIcon } from "@/components/global/icons";
import { Button } from "@featul/ui/components/button";
import { useInfiniteRequests } from "@/hooks/useInfiniteRequests";
import { useSession } from "@featul/auth/client";
import RequestItem from "./RequestItem";
import RequestGroupHeader, { NewRequestRow } from "./RequestGroupHeader";
import { TableHeader, tableInset } from "./table";
import { BulkBar } from "./BulkBar";
import { useColumnFilterState } from "./ColumnFilters";
import { notion } from "./page/notion";
import { cn } from "@featul/ui/lib/utils";
import { setSelecting } from "@/lib/selection/store";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { REQUEST_GROUP_ORDER, type RequestGroupStatus } from "@/lib/request/statuses";
import { normalizeRoadmapStatus } from "@/lib/roadmap";
import type { RequestItemData, RequestPatch } from "@/types/request";
import EmptyRequests from "./EmptyRequests";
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
import { placeAfterPin } from "@/lib/request/pin-order";
import { parseSortOrder } from "@/types/sort";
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

const NO_TOTALS: Record<string, number> = {};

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
    statusTotals = NO_TOTALS,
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
  const counts = useGroupCounts(statusTotals, source, listItems, groupOf);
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
  const handlePeekVote = useCallback(
    (postId: string, upvotes: number, hasVoted: boolean) =>
      setListItems((current) => current.map((item) => (item.id === postId ? { ...item, upvotes, hasVoted } : item))),
    [setListItems],
  );
  const sortOrder = parseSortOrder(searchParams.get("order"));
  const handlePeekPatch = useCallback(
    (postId: string, patch: RequestPatch) =>
      setListItems((current) => {
        const was = current.find((item) => item.id === postId);
        const patched = current.map((item) => (item.id === postId ? { ...item, ...patch } : item));
        // Pinned rows lead their group, so a pin or unpin moves the row as a refresh would.
        const pinChanged = patch.isPinned !== undefined && Boolean(was?.isPinned) !== patch.isPinned;
        return pinChanged ? placeAfterPin(patched, postId, Boolean(patch.isPinned), sortOrder) : patched;
      }),
    [setListItems, sortOrder],
  );
  const [newPostStatus, setNewPostStatus] = useState<RequestGroupStatus | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<RequestGroupStatus>>(() => new Set());
  const toggleGroup = useCallback(
    (status: RequestGroupStatus) =>
      setCollapsed((current) => {
        const next = new Set(current);
        if (next.has(status)) next.delete(status);
        else next.add(status);
        return next;
      }),
    [],
  );
  const startSelecting = useCallback(() => setSelecting(workspaceSlug, true), [workspaceSlug]);
  const { hasAnyFilter, clearAll } = useColumnFilterState();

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
  // Unticking the last picked row ends selecting, as in Notion.
  const pickedBefore = useRef(selection.selectedCount);
  const { isSelectingForRender, selectedCount, exitSelection } = selection;
  useEffect(() => {
    if (isSelectingForRender && selectedCount === 0 && pickedBefore.current > 0) exitSelection();
    pickedBefore.current = selectedCount;
  }, [isSelectingForRender, selectedCount, exitSelection]);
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
    if (!hasAnyFilter) return <EmptyRequests workspaceSlug={workspaceSlug} />;
    // Keep the column names, so the filter that emptied the table can be changed where it was set.
    return (
      <>
        <ul className="m-0 min-w-0 list-none p-0">
          <TableHeader isSelecting={false} allSelected={false} onToggleAll={() => undefined} />
        </ul>
        <EmptyRequests workspaceSlug={workspaceSlug} onClearFilters={clearAll} />
      </>
    );
  }

  const canAdd = Boolean(session?.user) && !selection.isSelectingForRender;
  const totalShown = Object.values(counts).reduce((sum, count) => sum + Math.max(count, 0), 0);

  return (
    <SelectableListShell
      variant="plain"
      className="w-full"
      wrapList={false}
      toolbar="none"
      isPending={isBusy}
      selection={selection}
      confirmOpen={confirmOpen}
      setConfirmOpen={setConfirmOpen}
      handleBulkDelete={handleBulkDelete}
      itemLabel="post"
      deleteDescription="This action cannot be undone. Comments, votes, and activity for these posts will be removed."
      totalCount={listItems.length}
    >
      <ul
        className="m-0 min-w-0 list-none p-0"
        {...dragSelection}
      >
        <TableHeader
          isSelecting={selection.isSelectingForRender}
          allSelected={selection.allSelected}
          onToggleAll={() => {
            if (!selection.isSelectingForRender) startSelecting();
            selection.toggleAll();
          }}
        />
        {orderedItems.map((item, index) => {
          const status = groupOf(item);
          const previous = orderedItems[index - 1];
          const next = orderedItems[index + 1];
          const isCollapsed = collapsed.has(status);
          // The group ends here once the next row is another status, or nothing more will load.
          const endsGroup = next ? groupOf(next) !== status : !hasMore;
          const startsGroup = !previous || groupOf(previous) !== status;
          return (
            <React.Fragment key={item.id}>
              {startsGroup ? (
                <RequestGroupHeader
                  status={status}
                  count={counts[status] ?? 0}
                  collapsed={isCollapsed}
                  onToggle={() => toggleGroup(status)}
                  onAdd={canAdd ? () => setNewPostStatus(status) : undefined}
                />
              ) : null}
              {isCollapsed ? null : (
                <RequestItem
                  item={item}
                  selectionIndex={index}
                  workspaceSlug={workspaceSlug}
                  linkBase={linkBase}
                  listQuery={listQuery}
                  onOpen={openPeek}
                  onIntent={prefetchRequest}
                  isPeeked={item.slug === peekSlug}
                  isFirst={startsGroup}
                  onStartSelecting={startSelecting}
                  {...selection.getItemSelectionProps(item.id, index)}
                />
              )}
              {canAdd && endsGroup && !isCollapsed ? (
                <NewRequestRow status={status} onAdd={() => setNewPostStatus(status)} />
              ) : null}
            </React.Fragment>
          );
        })}
        {hasMore ? null : (
          <li className={cn("flex h-9 list-none", tableInset, notion.font)}>
            <div className={cn("flex items-center px-2 text-xs uppercase tracking-[0.04em]", notion.faint)}>
              Count
              <span className={cn("ml-1.5 normal-case tracking-normal tabular-nums text-[13px]", notion.label)}>{totalShown}</span>
            </div>
          </li>
        )}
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
      <PeekDoor>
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
          onVoteChange={handlePeekVote}
          onPatch={handlePeekPatch}
          initialPeek={initialPeek}
          item={peekItem}
        />
      ) : null}
      </PeekDoor>
      {selection.isSelectingForRender ? (
        <BulkBar
          selectedCount={selection.selectedCount}
          isPending={isPending}
          isStatusPending={isStatusPending}
          onStatus={handleBulkStatus}
          onDelete={() => setConfirmOpen(true)}
          onExit={selection.exitSelection}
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
