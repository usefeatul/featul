"use client";

import PeekDoor from "@/components/global/PeekDoor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangelogEntryWithTags } from "@/app/workspaces/[slug]/changelog/data";
import { BulkBar } from "@/components/requests/BulkBar";
import { notion } from "@/components/requests/page/notion";
import { COLUMNS, tableInset } from "@/components/requests/table";
import { SelectableListShell } from "@/components/selection/SelectableListShell";
import { useBulkDeleteChangelog } from "@/hooks/useBulkDeleteList";
import { useGroupCounts } from "@/hooks/useGroupCounts";
import { useInBrowser } from "@/hooks/useInBrowser";
import { useRequestDragSelection } from "@/hooks/useRequestDragSelection";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { useSelectableList } from "@/hooks/useSelectableList";
import { CHANGELOG_GROUPS, changelogGroupOf, type ChangelogGroup } from "@/lib/changelog/view";
import { setSelecting } from "@/lib/selection/store";
import type { ChangelogDeletedEventDetail } from "@/types/events";
import { cn } from "@featul/ui/lib/utils";
import EmptyChangelog from "../EmptyChangelog";
import { ChangelogRow, EntryGroupHeader, NewEntryRow } from "./ChangelogRow";
import { EntryTableHeader } from "./columns";
import EntryPeek, { type PeekEntryData } from "./EntryPeek";
import { useChangelogViewState } from "./view-state";

type ChangelogTableProps = {
  items: ChangelogEntryWithTags[];
  workspaceSlug: string;
  /** Matching entries per group, including those on other pages. */
  groupCounts: Record<ChangelogGroup, number>;
  availableTags: ChangelogEntryWithTags["tags"];
  initialTotalCount: number;
  initialIsSelecting?: boolean;
  initialSelectedIds?: string[];
  /** The entry named by `?peek=`, loaded with the page. */
  initialPeek?: PeekEntryData;
};

export default function ChangelogTable({
  items,
  workspaceSlug,
  groupCounts,
  availableTags,
  initialTotalCount,
  initialIsSelecting,
  initialSelectedIds,
  initialPeek,
}: ChangelogTableProps) {
  // Edits and deletes show at once; a fresh list from the server replaces them.
  const [list, setList] = useState({ source: items, items });
  if (list.source !== items) setList({ source: items, items });
  const listItems = list.items;
  const setListItems = useCallback(
    (next: ChangelogEntryWithTags[] | ((current: ChangelogEntryWithTags[]) => ChangelogEntryWithTags[])) =>
      setList((current) => ({
        source: current.source,
        items: typeof next === "function" ? next(current.items) : next,
      })),
    [],
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const listKey = `changelog-${workspaceSlug}`;
  const counts = useGroupCounts(groupCounts, list.source, listItems, changelogGroupOf);
  // Sorting is stable, so each group keeps the order the server sent.
  const orderedItems = useMemo(
    () =>
      [...listItems].sort(
        (a, b) => CHANGELOG_GROUPS.indexOf(changelogGroupOf(a)) - CHANGELOG_GROUPS.indexOf(changelogGroupOf(b)),
      ),
    [listItems],
  );
  const itemIds = useMemo(() => orderedItems.map((item) => item.id), [orderedItems]);

  const { peekSlug: peekId, openPeek, closePeek } = useRequestPeek();
  // The editor starts from this, so it counts only for the page load that brought it, and only until
  // the entry is left or saved. A page restored by Back would otherwise hand it old text to save over.
  const inBrowser = useInBrowser();
  const [seed, setSeed] = useState(() => (inBrowser ? undefined : initialPeek));
  if (seed && seed.entry.id !== peekId) setSeed(undefined);
  const peekIndex = peekId ? orderedItems.findIndex((item) => item.id === peekId) : -1;
  const peekItem = peekIndex >= 0 ? orderedItems[peekIndex] : undefined;
  const peekPosition = peekItem
    ? (() => {
        const group = changelogGroupOf(peekItem);
        const place = orderedItems.slice(0, peekIndex + 1).filter((item) => changelogGroupOf(item) === group).length;
        const label = group === "draft" ? "Drafts" : group === "scheduled" ? "Scheduled" : "Published";
        return `${place} of ${counts[group] ?? place} in ${label}`;
      })()
    : undefined;

  const [collapsed, setCollapsed] = useState<ReadonlySet<ChangelogGroup>>(() => new Set());
  const toggleGroup = (group: ChangelogGroup) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });

  const { isFiltering, clearAll } = useChangelogViewState();
  const startSelecting = useCallback(() => setSelecting(listKey, true), [listKey]);

  const { isPending, isRefetching, handleBulkDelete } = useBulkDeleteChangelog({
    workspaceSlug,
    listKey,
    listItems,
    initialTotalCount,
    onItemsChange: setListItems,
    onComplete: () => setConfirmOpen(false),
  });

  // Deleting from the peek or a row's menu takes the row out straight away.
  useEffect(() => {
    const onDeleted = (event: Event) => {
      const detail = (event as CustomEvent<ChangelogDeletedEventDetail>).detail;
      if (detail.workspaceSlug !== workspaceSlug) return;
      setListItems((current) => current.filter((item) => item.id !== detail.entryId));
    };
    window.addEventListener("changelog:deleted", onDeleted);
    return () => window.removeEventListener("changelog:deleted", onDeleted);
  }, [workspaceSlug, setListItems]);

  const selection = useSelectableList({
    listKey,
    itemIds,
    initialIsSelecting,
    initialSelectedIds,
    isPending,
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
    enabled: selection.isSelectingForRender && !isPending && !confirmOpen,
    selectedIds: selection.selectedIdsSet,
    itemIds,
    setRangeSelected: selection.setRangeSelected,
  });

  const peek = (
    <PeekDoor key="peek">
    {peekId ? (
    <EntryPeek
      workspaceSlug={workspaceSlug}
      entryId={peekId}
      item={peekItem}
      tags={availableTags}
      initialData={seed?.entry.id === peekId ? seed : undefined}
      position={peekPosition}
      prevId={peekIndex > 0 ? orderedItems[peekIndex - 1]?.id : undefined}
      nextId={peekIndex >= 0 ? orderedItems[peekIndex + 1]?.id : undefined}
      onOpen={openPeek}
      onClose={closePeek}
      onSaved={(entryId, changes) => {
        setSeed(undefined);
        setListItems((current) => current.map((item) => (item.id === entryId ? { ...item, ...changes } : item)));
      }}
    />
    ) : null}
    </PeekDoor>
  );

  if (listItems.length === 0) {
    if (isRefetching) return peek;
    if (!isFiltering) {
      return (
        <>
          <EmptyChangelog workspaceSlug={workspaceSlug} />
          {peek}
        </>
      );
    }
    // Keep the column names, so the filter that emptied the table can be changed where it was set.
    return (
      <>
        <ul className="m-0 min-w-0 list-none p-0">
          <EntryTableHeader tags={availableTags} isSelecting={false} allSelected={false} onToggleAll={() => undefined} />
        </ul>
        <div className={cn("flex flex-col items-center gap-2 py-16 text-sm", notion.font, notion.label)}>
          <p>No entries match these filters.</p>
          <button type="button" onClick={clearAll} className="cursor-pointer text-[#2383E2]">
            Clear filters
          </button>
        </div>
        {peek}
      </>
    );
  }

  const totalShown = Object.values(counts).reduce((sum, count) => sum + Math.max(count, 0), 0);

  return (
    <>
      <SelectableListShell
        variant="plain"
        className="w-full"
        wrapList={false}
        toolbar="none"
        isPending={isPending}
        selection={selection}
        confirmOpen={confirmOpen}
        setConfirmOpen={setConfirmOpen}
        handleBulkDelete={handleBulkDelete}
        itemLabel="entry"
        itemLabelPlural="entries"
        deleteDescription="This action cannot be undone. These changelog entries will be permanently removed."
        totalCount={listItems.length}
      >
        <ul className="m-0 min-w-0 list-none p-0" {...dragSelection}>
          <EntryTableHeader
            tags={availableTags}
            isSelecting={selection.isSelectingForRender}
            allSelected={selection.allSelected}
            onToggleAll={() => {
              if (!selection.isSelectingForRender) startSelecting();
              selection.toggleAll();
            }}
          />
          {orderedItems.map((item, index) => {
            const group = changelogGroupOf(item);
            const previous = orderedItems[index - 1];
            const next = orderedItems[index + 1];
            const isCollapsed = collapsed.has(group);
            const startsGroup = !previous || changelogGroupOf(previous) !== group;
            const endsGroup = !next || changelogGroupOf(next) !== group;
            return (
              <React.Fragment key={item.id}>
                {startsGroup ? (
                  <EntryGroupHeader
                    group={group}
                    count={counts[group] ?? 0}
                    collapsed={isCollapsed}
                    onToggle={() => toggleGroup(group)}
                  />
                ) : null}
                {isCollapsed ? null : (
                  <ChangelogRow
                    item={item}
                    selectionIndex={index}
                    workspaceSlug={workspaceSlug}
                    onOpen={openPeek}
                    isPeeked={item.id === peekId}
                    isFirst={startsGroup}
                    onStartSelecting={startSelecting}
                    {...selection.getItemSelectionProps(item.id, index)}
                  />
                )}
                {endsGroup && group === "draft" && !isCollapsed && !selection.isSelectingForRender ? (
                  <NewEntryRow workspaceSlug={workspaceSlug} />
                ) : null}
              </React.Fragment>
            );
          })}
          <li className={cn("flex h-9 list-none", tableInset, notion.font)}>
            <div className={COLUMNS.gutter} />
            <div className={cn("flex items-center px-2 text-xs uppercase tracking-[0.04em]", notion.faint)}>
              Count
              <span className={cn("ml-1.5 text-[13px] normal-case tracking-normal tabular-nums", notion.label)}>
                {totalShown}
              </span>
            </div>
          </li>
        </ul>
      </SelectableListShell>
      {selection.isSelectingForRender ? (
        <BulkBar
          selectedCount={selection.selectedCount}
          isPending={isPending}
          onDelete={() => setConfirmOpen(true)}
          onExit={selection.exitSelection}
        />
      ) : null}
      {peek}
    </>
  );
}
