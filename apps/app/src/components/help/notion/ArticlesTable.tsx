"use client";

import PeekDoor from "@/components/global/PeekDoor";
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { ChangelogDraftIcon, ChangelogPublishedIcon, Plus } from "@/components/global/icons";
import { BulkBar, bulkBarButton } from "@/components/requests/BulkBar";
import { notion } from "@/components/requests/page/notion";
import { tableInset } from "@/components/requests/table";
import { DropLine, LiftedRow, mostlyVertical } from "@/components/roadmap/RowDrag";
import { useRowMotion } from "@/components/roadmap/rowMotion";
import { SelectableListShell } from "@/components/selection/SelectableListShell";
import { pluralizeItemLabel } from "@/components/selection/pluralize";
import { expectOk, helpTreeKey, useHelpTree, useRefreshHelpTree } from "@/hooks/useHelpTree";
import { useHelpArticleTrends } from "@/hooks/useHelpTrends";
import { useInBrowser } from "@/hooks/useInBrowser";
import { useRequestDragSelection } from "@/hooks/useRequestDragSelection";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { useSelectableList } from "@/hooks/useSelectableList";
import { getSelectedIds, removeSelectedIds, setSelecting } from "@/lib/selection/store";
import { CollectionDialog } from "../CollectionDialog";
import type { HelpAdminArticle, HelpAdminCollection, HelpAdminTree, HelpArticleRecord } from "../types";
import ArticlePeek from "./ArticlePeek";
import { ArticleTableHeader, ArticleTableTotals } from "./columns";
import Pricing from "@/components/sidebar/pricing";
import { FullLockTag, LockedNewCollection, emptyTrend, freeCollectionLimit, publishFull } from "./trends";
import { placed, useArticleDrag, type DropTarget } from "./drag";
import { EmptyArticles } from "./EmptyArticles";
import { ArticleRow, CollectionHeader, NewArticleRow, type Edges, type Move } from "./rows";
import { NO_COLLECTION, groupArticles, groupKeyOf, useArticleViewState, type ArticleStatus } from "./view";

/** Where a menu move takes an item; null when it is already there. */
function moved(ids: string[], id: string, move: Move) {
  const from = ids.indexOf(id);
  if (from < 0) return null;
  const to = move === "top" ? 0 : move === "bottom" ? ids.length - 1 : from + (move === "up" ? -1 : 1);
  if (to < 0 || to >= ids.length || to === from) return null;
  return arrayMove(ids, from, to);
}

const edgesOf = (index: number, length: number): Edges => ({ first: index <= 0, last: index >= length - 1 });

type ArticlesTableProps = {
  workspaceSlug: string;
  initialTree: HelpAdminTree;
  initialIsSelecting?: boolean;
  initialSelectedIds?: string[];
  /** The article named by `?peek=`, loaded with the page. */
  initialRecord?: HelpArticleRecord;
};

/** The help center as a Notion database: articles grouped by collection, in the order readers see. */
export default function ArticlesTable({
  workspaceSlug,
  initialTree,
  initialIsSelecting,
  initialSelectedIds,
  initialRecord,
}: ArticlesTableProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const refresh = useRefreshHelpTree(workspaceSlug);
  const { data: serverTree = initialTree } = useHelpTree(workspaceSlug, initialTree);
  // Moves and edits show at once; whatever is fetched next replaces them.
  const [local, setLocal] = useState({ source: serverTree, tree: serverTree });
  if (local.source !== serverTree) setLocal({ source: serverTree, tree: serverTree });
  const tree = local.tree;

  const change = useCallback(
    (update: (current: HelpAdminTree) => HelpAdminTree) => {
      const key = helpTreeKey(workspaceSlug);
      void queryClient.cancelQueries({ queryKey: key });
      setLocal((current) => ({ source: current.source, tree: update(current.tree) }));
      queryClient.setQueryData<HelpAdminTree>(key, (current) => (current ? update(current) : current));
    },
    [queryClient, workspaceSlug],
  );

  // Saves run one at a time so quick successive moves land on the server in order.
  const saving = useRef<Promise<void>>(Promise.resolve());
  const save = useCallback(
    (request: () => Promise<Parameters<typeof expectOk>[0]>, fallback: string) => {
      saving.current = saving.current.then(async () => {
        try {
          await expectOk(await request(), fallback);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : fallback);
          await refresh();
        }
      });
      return saving.current;
    },
    [refresh],
  );

  const { view, isFiltering, clearAll } = useArticleViewState();
  const listRef = useRef<HTMLUListElement>(null);
  const { data: trendData } = useHelpArticleTrends(workspaceSlug);
  // Recent views, once loaded and only on plans that include them.
  const trends = trendData?.allowed ? trendData.articles : undefined;
  // Set on plans without analytics, where the Views and Helpful columns offer Starter.
  const lockedSlug = trendData && !trendData.allowed ? workspaceSlug : undefined;
  const groups = useMemo(() => groupArticles(tree, view, trends), [tree, view, trends]);
  const capture = useRowMotion(listRef);

  /** Puts an article into a collection, whose articles are then in the order `ids`. */
  const place = useCallback(
    (articleId: string, groupKey: string, ids: string[]) => {
      const article = tree.articles.find((candidate) => candidate.id === articleId);
      if (!article) return;
      const collectionId = groupKey === NO_COLLECTION ? null : groupKey;
      const same = article.collectionId === collectionId;
      change((current) => {
        const byId = new Map(current.articles.map((item) => [item.id, item]));
        const inGroup = new Set(ids);
        const ordered = ids.flatMap((id) => {
          const item = byId.get(id);
          if (!item) return [];
          return [id === articleId ? { ...item, collectionId } : item];
        });
        return { ...current, articles: [...current.articles.filter((item) => !inGroup.has(item.id)), ...ordered] };
      });
      void save(
        () =>
          same
            ? client.help.articlesReorder.$post({ slug: workspaceSlug, ids })
            : client.help.articlesMove.$post({ slug: workspaceSlug, articleId, collectionId, ids }),
        "Couldn't move the article",
      );
    },
    [tree, change, save, workspaceSlug],
  );

  /** The destination's new order, or null when the drop would change nothing. */
  const resultOf = useCallback(
    (articleId: string, target: DropTarget) => {
      const destination = groups.find((group) => group.key === target.group)?.all.map((a) => a.id) ?? [];
      const ids = placed(destination, articleId, target.before);
      const unchanged = destination.includes(articleId) && ids.every((id, index) => id === destination[index]);
      return unchanged ? null : ids;
    },
    [groups],
  );

  const drag = useArticleDrag({
    listRef,
    onDrop: (articleId, target, card) => {
      if (card) capture(articleId, target.group, card);
      const ids = resultOf(articleId, target);
      if (ids) place(articleId, target.group, ids);
    },
  });
  const liftedId = drag.lifted?.id;
  const line = liftedId && drag.target && resultOf(liftedId, drag.target) ? drag.target : null;

  // A collection with nothing to show stays, to write into; while filtering it would only be noise.
  const visible = groups.filter((group) =>
    isFiltering ? group.shown.length > 0 : group.collection || group.all.length > 0 || Boolean(liftedId),
  );
  const itemIds = useMemo(() => groups.flatMap((group) => group.shown.map((a) => a.id)), [groups]);
  const itemIndex = useMemo(() => new Map(itemIds.map((id, index) => [id, index])), [itemIds]);

  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const toggleGroup = (key: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // The side peek.
  const { peekSlug: peekId, openPeek, closePeek } = useRequestPeek();
  // The editor starts from this, so it counts only for the page load that brought it.
  const inBrowser = useInBrowser();
  const [seed, setSeed] = useState(() => (inBrowser ? undefined : initialRecord));
  if (seed && seed.id !== peekId) setSeed(undefined);
  const peekItem = peekId ? tree.articles.find((article) => article.id === peekId) : undefined;
  const peekGroup = peekItem ? groups.find((group) => group.key === groupKeyOf(peekItem)) : undefined;
  const peekList = peekGroup?.shown.some((a) => a.id === peekId) ? peekGroup.shown : (peekGroup?.all ?? []);
  const peekIndex = peekId ? itemIds.indexOf(peekId) : -1;
  const peekPosition = peekItem
    ? `${peekList.findIndex((a) => a.id === peekId) + 1} of ${peekList.length} in ${peekGroup?.collection?.name ?? "No collection"}`
    : undefined;

  const pageHref = (articleId: string) => `/workspaces/${workspaceSlug}/help/${articleId}/edit`;
  const newHref = (groupKey: string) => `/workspaces/${workspaceSlug}/help/new?collection=${groupKey}`;

  // Selecting and the bulk actions.
  const listKey = `help-${workspaceSlug}`;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState<"delete" | ArticleStatus | null>(null);
  const selection = useSelectableList({
    listKey,
    itemIds,
    initialIsSelecting,
    initialSelectedIds,
    isPending: bulkAction !== null,
    confirmOpen,
    setConfirmOpen,
  });
  const { isSelectingForRender, selectedCount, exitSelection } = selection;
  // Unticking the last picked row ends selecting, as in Notion.
  const pickedBefore = useRef(selectedCount);
  useEffect(() => {
    if (isSelectingForRender && selectedCount === 0 && pickedBefore.current > 0) exitSelection();
    pickedBefore.current = selectedCount;
  }, [isSelectingForRender, selectedCount, exitSelection]);
  const startSelecting = useCallback(() => setSelecting(listKey, true), [listKey]);
  const dragSelection = useRequestDragSelection({
    enabled: isSelectingForRender && bulkAction === null && !confirmOpen,
    selectedIds: selection.selectedIdsSet,
    itemIds,
    setRangeSelected: selection.setRangeSelected,
  });

  const selected = tree.articles.filter((article) => selection.selectedIdsSet.has(article.id));
  /** Selected ids that still exist; stale ones from another tab are dropped. */
  const takeSelected = () => {
    const known = new Set(itemIds);
    return getSelectedIds(listKey).filter((id) => known.has(id));
  };

  const forget = (ids: string[]) => {
    const gone = new Set(ids);
    change((current) => ({ ...current, articles: current.articles.filter((a) => !gone.has(a.id)) }));
    removeSelectedIds(listKey, ids);
  };

  const handleBulkDelete = async () => {
    const ids = takeSelected();
    if (ids.length === 0) return;
    setBulkAction("delete");
    try {
      const res = await client.help.articlesDelete.$post({ slug: workspaceSlug, articleIds: ids });
      await expectOk(res, "Couldn't delete the articles");
      forget(ids);
      setConfirmOpen(false);
      toast.success(`Deleted ${ids.length} ${pluralizeItemLabel("article", ids.length)}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the articles");
    } finally {
      setBulkAction(null);
      await refresh();
    }
  };

  const handleBulkStatus = async (status: ArticleStatus) => {
    const ids = takeSelected().filter((id) => tree.articles.find((a) => a.id === id)?.status !== status);
    if (ids.length === 0) return;
    setBulkAction(status);
    try {
      const res = await client.help.articlesSetStatus.$post({ slug: workspaceSlug, articleIds: ids, status });
      await expectOk(res, "Couldn't update the articles");
      const { updated, skipped, limit } = (await res.json()) as {
        updated: number;
        skipped: number;
        limit: number | null;
      };
      removeSelectedIds(listKey, ids);
      toast.success(
        `${status === "published" ? "Published" : "Unpublished"} ${updated} ${pluralizeItemLabel("article", updated)}`,
      );
      if (skipped > 0) {
        toast.error(
          `${skipped} ${pluralizeItemLabel("article", skipped)} left as draft: published articles limit reached (${limit})`,
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the articles");
    } finally {
      setBulkAction(null);
      await refresh();
    }
  };

  // One row's actions.
  const [deleting, setDeleting] = useState<HelpAdminArticle | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  // On the free plan, once every published spot is taken, Publish opens the plans instead.
  const publishLocked =
    Boolean(lockedSlug) && publishFull(tree.articles.filter((a) => a.status === "published").length);
  const [plansOpen, setPlansOpen] = useState(false);

  const toggleStatus = async (article: HelpAdminArticle) => {
    const status: ArticleStatus = article.status === "published" ? "draft" : "published";
    if (status === "published" && publishLocked) return setPlansOpen(true);
    try {
      const res = await client.help.articlesUpdate.$post({ slug: workspaceSlug, articleId: article.id, status });
      await expectOk(res, "Couldn't update the article");
      change((current) => ({
        ...current,
        articles: current.articles.map((a) => (a.id === article.id ? { ...a, status } : a)),
      }));
      toast.success(status === "published" ? "Article published" : "Article unpublished");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the article");
    } finally {
      await refresh();
    }
  };

  const deleteArticle = async () => {
    if (!deleting) return;
    setDeletePending(true);
    try {
      const res = await client.help.articlesDelete.$post({ slug: workspaceSlug, articleIds: [deleting.id] });
      await expectOk(res, "Couldn't delete the article");
      forget([deleting.id]);
      setDeleting(null);
      toast.success("Article deleted");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the article");
    } finally {
      setDeletePending(false);
    }
  };

  const moveArticle = (articleId: string, move: Move) => {
    const group = groups.find((candidate) => candidate.all.some((a) => a.id === articleId));
    const ids = group && moved(group.all.map((a) => a.id), articleId, move);
    if (group && ids) place(articleId, group.key, ids);
  };

  // Collections.
  const [editing, setEditing] = useState<HelpAdminCollection | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<HelpAdminCollection | null>(null);
  const [removePending, setRemovePending] = useState(false);
  const collectionIds = tree.collections.map((collection) => collection.id);

  const moveCollection = (collectionId: string, move: Move) => {
    const ids = moved(collectionIds, collectionId, move);
    if (!ids) return;
    change((current) => {
      const byId = new Map(current.collections.map((c) => [c.id, c]));
      return { ...current, collections: ids.flatMap((id) => byId.get(id) ?? []) };
    });
    void save(
      () => client.help.collectionsReorder.$post({ slug: workspaceSlug, ids }),
      "Couldn't move the collection",
    );
  };

  const deleteCollection = async () => {
    if (!removing) return;
    setRemovePending(true);
    try {
      const res = await client.help.collectionsDelete.$post({ slug: workspaceSlug, collectionId: removing.id });
      await expectOk(res, "Couldn't delete the collection");
      await refresh();
      setRemoving(null);
      toast.success("Collection deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the collection");
    } finally {
      setRemovePending(false);
    }
  };

  const dndId = useId();

  const peek = (
    <PeekDoor key="peek">
    {peekId ? (
    <ArticlePeek
      workspaceSlug={workspaceSlug}
      articleId={peekId}
      item={peekItem}
      collections={tree.collections}
      initialRecord={seed?.id === peekId ? seed : undefined}
      position={peekPosition}
      prevId={peekIndex > 0 ? itemIds[peekIndex - 1] : undefined}
      nextId={peekIndex >= 0 ? itemIds[peekIndex + 1] : undefined}
      onOpen={openPeek}
      onClose={closePeek}
    />
    ) : null}
    </PeekDoor>
  );

  if (tree.collections.length === 0 && tree.articles.length === 0) {
    return (
      <>
        <EmptyArticles workspaceSlug={workspaceSlug} />
        {peek}
      </>
    );
  }

  const header = (
    <ArticleTableHeader
      articles={tree.articles}
      trendDays={trends ? trendData?.days : undefined}
      lockedSlug={lockedSlug}
      isSelecting={isSelectingForRender}
      allSelected={selection.allSelected}
      onToggleAll={() => {
        if (!isSelectingForRender) startSelecting();
        selection.toggleAll();
      }}
    />
  );

  if (isFiltering && visible.length === 0) {
    // Keep the column names, so the filter that emptied the table can be changed where it was set.
    return (
      <>
        <ul className="m-0 min-w-0 list-none p-0">{header}</ul>
        <div className={cn("flex flex-col items-center gap-2 py-16 text-sm", notion.font, notion.label)}>
          <p className="m-0">No articles match these filters.</p>
          <button type="button" onClick={clearAll} className="cursor-pointer text-[#2383E2]">
            Clear filters
          </button>
        </div>
        {peek}
      </>
    );
  }

  const draggable = view.sort === "order" && !isFiltering && !isSelectingForRender;
  const canMove = view.sort === "order" && !isFiltering;

  return (
    <>
      <SelectableListShell
        variant="plain"
        className="w-full"
        wrapList={false}
        toolbar="none"
        isPending={bulkAction === "delete"}
        selection={selection}
        confirmOpen={confirmOpen}
        setConfirmOpen={setConfirmOpen}
        handleBulkDelete={() => void handleBulkDelete()}
        itemLabel="article"
        deleteDescription="This action cannot be undone. These articles will be permanently removed from your help center."
        totalCount={itemIds.length}
      >
        <DndContext id={dndId} modifiers={[mostlyVertical]} {...drag.context}>
          <ul ref={listRef} className="m-0 min-w-0 list-none p-0 pb-6" {...dragSelection}>
            {header}
            {visible.map((group) => {
              const isCollapsed = collapsed.has(group.key);
              const dropping = line?.group === group.key;
              const collectionIndex = group.collection ? collectionIds.indexOf(group.collection.id) : -1;
              return (
                <li key={group.key} data-status-group={group.key} className="relative list-none">
                  <ul className="m-0 list-none p-0">
                    <CollectionHeader
                      collection={group.collection}
                      count={isFiltering ? group.shown.length : group.all.length}
                      collapsed={isCollapsed}
                      newHref={newHref(group.key)}
                      edges={edgesOf(collectionIndex, collectionIds.length)}
                      onToggle={() => toggleGroup(group.key)}
                      onEdit={() => setEditing(group.collection)}
                      onMove={(move) => group.collection && moveCollection(group.collection.id, move)}
                      onDelete={() => setRemoving(group.collection)}
                    />
                    {isCollapsed
                      ? null
                      : group.shown.map((article, index) => (
                          <React.Fragment key={article.id}>
                            {dropping && line.before === article.id ? <DropLine /> : null}
                            <ArticleRow
                              article={article}
                              trend={trends ? (trends[article.id] ?? emptyTrend(trendData!.days)) : undefined}
                              lockedSlug={lockedSlug}
                              href={pageHref(article.id)}
                              selectionIndex={itemIndex.get(article.id) ?? 0}
                              onStartSelecting={startSelecting}
                              isPeeked={article.id === peekId}
                              isFirst={index === 0}
                              draggable={draggable}
                              edges={canMove ? edgesOf(index, group.shown.length) : undefined}
                              onOpen={openPeek}
                              onOpenPage={(id) => router.push(pageHref(id))}
                              onToggleStatus={(a) => void toggleStatus(a)}
                              publishLocked={publishLocked}
                              onMove={moveArticle}
                              onDelete={setDeleting}
                              {...selection.getItemSelectionProps(article.id, itemIndex.get(article.id) ?? 0)}
                            />
                          </React.Fragment>
                        ))}
                    {!isCollapsed && dropping && line.before === null ? <DropLine /> : null}
                    {!isCollapsed && !isFiltering && !isSelectingForRender ? (
                      <NewArticleRow href={newHref(group.key)} />
                    ) : null}
                  </ul>
                  {isCollapsed && dropping ? (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 right-4 left-1 z-10 rounded-[8px] bg-[#2383E2]/[0.1] ring-1 ring-[#2383E2] ring-inset sm:right-6 sm:left-9 lg:right-10"
                    />
                  ) : null}
                </li>
              );
            })}
            <ArticleTableTotals
              articles={visible.flatMap((group) => group.shown)}
              trends={trends}
              lockedSlug={lockedSlug}
              everyArticle={tree.articles}
            />
            {isFiltering ? null : (
              <li className={cn("flex h-10 list-none", tableInset, notion.font)}>
                {lockedSlug && freeCollectionLimit !== null && tree.collections.length >= freeCollectionLimit ? (
                  <LockedNewCollection
                    workspaceSlug={lockedSlug}
                    collections={tree.collections.length}
                    className={cn("flex cursor-pointer items-center gap-2 rounded-[5px] pr-1 pl-2 text-sm", notion.hover, notion.faint)}
                  >
                    <Plus aria-hidden className="size-3.5" />
                    New collection
                  </LockedNewCollection>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className={cn("flex cursor-pointer items-center gap-2 rounded-[5px] px-2 text-sm", notion.hover, notion.faint)}
                  >
                    <Plus aria-hidden className="size-3.5" />
                    New collection
                  </button>
                )}
              </li>
            )}
          </ul>
          <DragOverlay dropAnimation={null} zIndex={60}>
            {drag.lifted ? <LiftedRow lifted={drag.lifted} className="h-9" /> : null}
          </DragOverlay>
        </DndContext>
      </SelectableListShell>

      {isSelectingForRender ? (
        <BulkBar
          selectedCount={selectedCount}
          isPending={bulkAction === "delete"}
          onDelete={() => setConfirmOpen(true)}
          onExit={exitSelection}
        >
          {/* Only the moves that apply to the selection are offered. */}
          {selected.some((a) => a.status === "draft") ? (
            <button
              type="button"
              disabled={bulkAction !== null}
              onClick={() => (publishLocked ? setPlansOpen(true) : void handleBulkStatus("published"))}
              className={cn(bulkBarButton, "flex items-center")}
            >
              <ChangelogPublishedIcon className="size-3.5" />
              {bulkAction === "published" ? "Publishing…" : "Publish"}
              {publishLocked ? (
                <>
                  <FullLockTag className="ml-1" />
                  <span className="sr-only">. Every published spot on the free plan is taken. View plans</span>
                </>
              ) : null}
            </button>
          ) : null}
          {selected.some((a) => a.status === "published") ? (
            <button
              type="button"
              disabled={bulkAction !== null}
              onClick={() => void handleBulkStatus("draft")}
              className={cn(bulkBarButton, "flex items-center")}
            >
              <ChangelogDraftIcon className="size-3.5" />
              {bulkAction === "draft" ? "Unpublishing…" : "Unpublish"}
            </button>
          ) : null}
        </BulkBar>
      ) : null}
      {publishLocked && lockedSlug ? (
        <Pricing slug={lockedSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}

      <DestructiveConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        isPending={deletePending}
        onConfirm={deleteArticle}
        title="Delete article"
        description="This article will be permanently removed from your help center."
      />
      <DestructiveConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        isPending={removePending}
        onConfirm={deleteCollection}
        title="Delete collection"
        description="The collection is removed. Its articles are kept and move to No collection."
      />
      <CollectionDialog
        open={creating || Boolean(editing)}
        onOpenChange={(open) => {
          if (open) return;
          setCreating(false);
          setEditing(null);
        }}
        workspaceSlug={workspaceSlug}
        collection={editing}
      />
      {peek}
    </>
  );
}
