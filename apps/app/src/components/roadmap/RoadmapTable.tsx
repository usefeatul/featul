"use client";

import PeekDoor from "@/components/global/PeekDoor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@featul/auth/client";
import { DndContext, DragOverlay, pointerWithin } from "@dnd-kit/core";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import { BulkBar } from "@/components/requests/BulkBar";
import EmptyRequests from "@/components/requests/EmptyRequests";
import RequestGroupHeader, { NewRequestRow } from "@/components/requests/RequestGroupHeader";
import RequestPeek from "@/components/requests/page/RequestPeek";
import { TableHeader } from "@/components/requests/table";
import { SelectableListShell } from "@/components/selection/SelectableListShell";
import { useBulkDeleteRequests } from "@/hooks/useBulkDeleteList";
import { useBulkStatusUpdate } from "@/hooks/useBulkStatusUpdate";
import { useRequestDragSelection } from "@/hooks/useRequestDragSelection";
import { REQUEST_PEEK_PARAM, useRequestPeek } from "@/hooks/useRequestPeek";
import { useRoadmapFilters } from "@/hooks/useRoadmapFilters";
import { useSelectableList } from "@/hooks/useSelectableList";
import { prefetchRequestPage, type RequestPageData } from "@/lib/request/page-cache";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import { normalizeRoadmapStatus, sortRoadmapItems, statusLabel, type RoadmapStatus } from "@/lib/roadmap";
import { setSelecting } from "@/lib/selection/store";
import type { RequestItemData, RequestPatch } from "@/types/request";
import { buildRoadmapUrl } from "@/utils/roadmap/url";
import { DraggableRow, DropLine, LiftedRow, StatusDropGroup, UndoToast, mostlyVertical, useRowDrag } from "./RowDrag";

/** What is under way reads first, then what comes next. */
const GROUP_ORDER: RequestGroupStatus[] = ["progress", "planned", "review", "pending", "completed", "closed"];

/** Finished work stays one click away, so it doesn't bury what is still moving. */
const COLLAPSED_AT_FIRST: RequestGroupStatus[] = ["completed", "closed"];

const groupOf = (item: RequestItemData) => normalizeRoadmapStatus(item.roadmapStatus) as RequestGroupStatus;

/**
 * The roadmap as a table grouped by status. Rows drag between statuses, with a
 * few seconds to undo, and requests open in the side peek.
 */
export default function RoadmapTable({
  workspaceSlug,
  items,
  initialPeek,
}: {
  workspaceSlug: string;
  items: RequestItemData[];
  /** The request in `?peek=`, loaded with the page so a refresh shows it at once. */
  initialPeek?: { slug: string; data: RequestPageData };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const listKey = `roadmap:${workspaceSlug}`;

  const [listItems, setListItems] = useState(items);
  // A refresh or filter change brings a new list, which replaces what was changed here.
  const [source, setSource] = useState(items);
  if (source !== items) {
    setSource(items);
    setListItems(items);
  }

  const listRef = useRef<HTMLUListElement>(null);
  const drag = useRowDrag({ workspaceSlug, items: listItems, onItemsChange: setListItems, listRef });
  const { commit, discard, draggingItem, over, shownItems } = drag;

  useEffect(() => {
    const onDeleted = (event: Event) => {
      const detail = (event as CustomEvent<{ postId?: string; workspaceSlug?: string }>).detail;
      if (!detail?.postId || detail.workspaceSlug !== workspaceSlug) return;
      discard(detail.postId);
      setListItems((current) => current.filter((item) => item.id !== detail.postId));
    };
    window.addEventListener("post:deleted", onDeleted);
    return () => window.removeEventListener("post:deleted", onDeleted);
  }, [workspaceSlug, discard]);

  const { grouped, filters } = useRoadmapFilters(shownItems);
  const [collapsed, setCollapsed] = useState<ReadonlySet<RequestGroupStatus>>(() => new Set(COLLAPSED_AT_FIRST));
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

  // Every status shows, empty or not, so there is always somewhere to drop a row.
  const groups = useMemo(
    () => GROUP_ORDER.map((status) => ({ status, items: (grouped[status] ?? []) as RequestItemData[] })),
    [grouped],
  );
  const orderedItems = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  // Only rows on screen can be picked, so "select all" never reaches into a closed group.
  const visibleIds = useMemo(
    () => groups.flatMap((group) => (collapsed.has(group.status) ? [] : group.items.map((item) => item.id))),
    [groups, collapsed],
  );

  const { peekSlug, openPeek, closePeek } = useRequestPeek();
  // The peek reads the request from the server, so a held move to it is saved first.
  const openRequest = useCallback(
    (slug: string) => {
      if (drag.pending?.slug === slug) void commit();
      openPeek(slug);
    },
    [drag.pending, commit, openPeek],
  );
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
  const peekPosition = (() => {
    if (!peekItem) return undefined;
    const status = groupOf(peekItem);
    const siblings = (grouped[status] ?? []) as RequestItemData[];
    return `${siblings.indexOf(peekItem) + 1} of ${siblings.length} in ${statusLabel(status)}`;
  })();
  const handlePeekStatus = useCallback(
    (postId: string, status: RoadmapStatus) => {
      // A status picked in the peek is the newer word.
      discard(postId);
      setListItems((current) =>
        current.map((item) => (item.id === postId ? { ...item, roadmapStatus: status } : item)),
      );
    },
    [discard],
  );

  const handlePeekVote = useCallback(
    (postId: string, upvotes: number, hasVoted: boolean) =>
      setListItems((current) => current.map((item) => (item.id === postId ? { ...item, upvotes, hasVoted } : item))),
    [setListItems],
  );
  const handlePeekPatch = useCallback(
    (postId: string, patch: RequestPatch) =>
      setListItems((current) => current.map((item) => (item.id === postId ? { ...item, ...patch } : item))),
    [setListItems],
  );

  const [newPostStatus, setNewPostStatus] = useState<RequestGroupStatus | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const startSelecting = useCallback(() => setSelecting(listKey, true), [listKey]);

  const { isPending, handleBulkDelete } = useBulkDeleteRequests({
    workspaceSlug,
    listKey,
    listItems,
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
    itemIds: visibleIds,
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
  // Bulk actions work on saved statuses, and their bar takes the undo bar's place.
  useEffect(() => {
    if (isSelectingForRender) void commit();
  }, [isSelectingForRender, commit]);
  const dragSelection = useRequestDragSelection({
    enabled: isSelectingForRender && !isBusy && !confirmOpen,
    selectedIds: selection.selectedIdsSet,
    itemIds: visibleIds,
    setRangeSelected: selection.setRangeSelected,
  });

  const createModal = newPostStatus ? (
    <CreatePostModal
      open
      onOpenChange={(open) => {
        if (!open) setNewPostStatus(null);
      }}
      workspaceSlug={workspaceSlug}
      user={session?.user}
      initialStatus={newPostStatus}
    />
  ) : null;

  if (listItems.length === 0) {
    const isFiltered = filters.board.length > 0 || filters.tag.length > 0 || Boolean(filters.search);
    if (!isFiltered) return <EmptyRequests workspaceSlug={workspaceSlug} />;
    return (
      <>
        <ul className="m-0 min-w-0 list-none p-0">
          <TableHeader roadmap isSelecting={false} allSelected={false} onToggleAll={() => undefined} />
        </ul>
        <EmptyRequests
          workspaceSlug={workspaceSlug}
          onClearFilters={() =>
            router.replace(buildRoadmapUrl(workspaceSlug, searchParams, { board: [], tag: [], search: "" }), {
              scroll: false,
            })
          }
        />
      </>
    );
  }

  const canAdd = Boolean(session?.user) && !isSelectingForRender;
  // The group a drop would move the row to, and where in it the sort would put it.
  const target = draggingItem && over && over !== groupOf(draggingItem) ? over : null;
  const targetIndex =
    target && draggingItem
      ? sortRoadmapItems(
          [...((grouped[target] ?? []) as RequestItemData[]), draggingItem],
          filters.order,
        ).indexOf(draggingItem)
      : -1;
  let selectionIndex = -1;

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
      <DndContext {...drag.context} collisionDetection={pointerWithin}>
        <ul ref={listRef} className="m-0 min-w-0 list-none p-0" {...dragSelection}>
          <TableHeader
            roadmap
            isSelecting={isSelectingForRender}
            allSelected={selection.allSelected}
            onToggleAll={() => {
              if (!isSelectingForRender) startSelecting();
              selection.toggleAll();
            }}
          />
          {groups.map(({ status, items: groupItems }) => {
            const isCollapsed = collapsed.has(status);
            const lineAt = target === status && !isCollapsed ? targetIndex : -1;
            return (
              <StatusDropGroup key={status} status={status} lit={target === status && isCollapsed}>
                <RequestGroupHeader
                  status={status}
                  count={groupItems.length}
                  collapsed={isCollapsed}
                  onToggle={() => toggleGroup(status)}
                  onAdd={canAdd ? () => setNewPostStatus(status) : undefined}
                />
                {isCollapsed
                  ? null
                  : groupItems.map((item, index) => {
                      selectionIndex += 1;
                      return (
                        <React.Fragment key={item.id}>
                          {index === lineAt ? <DropLine /> : null}
                          <DraggableRow
                            item={item}
                            showUpdated
                            // While rows are being picked, a drag picks a range instead.
                            dragDisabled={isSelectingForRender || isBusy}
                            selectionIndex={selectionIndex}
                            workspaceSlug={workspaceSlug}
                            listQuery={listQuery}
                            onOpen={openRequest}
                            onIntent={prefetchRequest}
                            onContextMenu={drag.pending?.id === item.id ? () => void commit() : undefined}
                            isPeeked={item.slug === peekSlug}
                            isFirst={index === 0}
                            onStartSelecting={startSelecting}
                            {...selection.getItemSelectionProps(item.id, selectionIndex)}
                          />
                        </React.Fragment>
                      );
                    })}
                {lineAt === groupItems.length ? <DropLine /> : null}
                {canAdd && !isCollapsed ? (
                  <NewRequestRow status={status} onAdd={() => setNewPostStatus(status)} />
                ) : null}
              </StatusDropGroup>
            );
          })}
        </ul>
        <DragOverlay dropAnimation={null} modifiers={[mostlyVertical]}>
          {drag.lifted ? <LiftedRow lifted={drag.lifted} /> : null}
        </DragOverlay>
      </DndContext>
      {drag.pending && !isSelectingForRender ? (
        <UndoToast move={drag.pending} onUndo={drag.undo} />
      ) : null}
      <PeekDoor>
      {peekSlug ? (
        <RequestPeek
          workspaceSlug={workspaceSlug}
          slug={peekSlug}
          prevSlug={peekIndex > 0 ? orderedItems[peekIndex - 1]?.slug : undefined}
          nextSlug={peekIndex >= 0 ? orderedItems[peekIndex + 1]?.slug : undefined}
          position={peekPosition}
          onOpen={openRequest}
          onClose={closePeek}
          onStatusChange={handlePeekStatus}
          onVoteChange={handlePeekVote}
          onPatch={handlePeekPatch}
          initialPeek={initialPeek}
          item={peekItem}
          listPath="roadmap"
        />
      ) : null}
      </PeekDoor>
      {isSelectingForRender ? (
        <BulkBar
          selectedCount={selectedCount}
          isPending={isPending}
          isStatusPending={isStatusPending}
          onStatus={handleBulkStatus}
          onDelete={() => setConfirmOpen(true)}
          onExit={exitSelection}
        />
      ) : null}
      {createModal}
    </SelectableListShell>
  );
}
