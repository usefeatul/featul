"use client"

import React from "react";
import { useSearchParams } from "next/navigation";
import type { RequestItemData } from "@/types/request";

import { BoardsDropdown } from "./BoardsDropdown";
import { SubdomainListLayout } from "./SubdomainListLayout";
import { SubdomainListEmptyState } from "./SubdomainListEmptyState";
import { SubdomainActiveSearchHeader } from "./SubdomainActiveSearchHeader";
import EmptyDomainPosts from "./EmptyPosts";
import { Toolbar } from "@featul/ui/components/toolbar";
import { parseRoadmapStatusFilter } from "@/utils/subdomain/status";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { IdeaComposer, IdeaListHeader } from "./portal/ListTop";
import { IdeaRow } from "./portal/IdeaRow";
import { PortalRequestPeek } from "./portal/RequestPeek";
import { MobileIdeaList } from "./portal/MobileIdeaList";
import { ShareIdeaButton } from "./ShareIdeaButton";
import { LoadMore } from "@/components/global/LoadMore";
import { useIdeaPages } from "./portal/useIdeaPages";

type Item = RequestItemData;

export function MainContent({
  subdomain,
  slug,
  items,
  totalCount,
  page,
  pageSize,
  sidebarPosition = "right",
  initialBoards,
  selectedBoard,
  linkPrefix,
}: {
  subdomain: string;
  slug: string;
  items: Item[];
  totalCount: number;
  page: number;
  pageSize: number;
  sidebarPosition?: "left" | "right";
  initialBoards?: Array<{ id: string; name: string; slug: string; postCount?: number; hidePublicMemberIdentity?: boolean }>;
  selectedBoard?: string;
  linkPrefix?: string;
}) {
  const search = useSearchParams();
  const boardParam = search.get("board") || undefined;
  const searchQuery = (search.get("search") || "").trim();
  const selectedStatuses = parseRoadmapStatusFilter(search.get("status"));
  const paginationBasePath = selectedBoard ? `/board/${selectedBoard}` : "/";
  // A new sort starts the list from the top again.
  const sortKeepParams = selectedBoard ? ["search", "status"] : ["board", "search", "status"];
  const [listItems, setListItems] = React.useState<Item[]>(items || []);
  React.useEffect(() => {
    setListItems(items || []);
  }, [items]);
  const orderParam = String(search.get("order") || "likes").toLowerCase();
  // Later pages load as the end of the list comes into view, on phones and desktop alike.
  const pages = useIdeaPages({
    workspaceSlug: slug,
    items: items || [],
    totalCount,
    page,
    pageSize,
    board: selectedBoard || boardParam,
  });
  const { updateItem, removeItem } = pages;
  const handleVoteChange = React.useCallback((id: string, upvotes: number, hasVoted: boolean) => {
    updateItem(id, { upvotes, hasVoted });
    setListItems((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, upvotes, hasVoted } : p));
      if (orderParam === "likes") {
        next.sort(
          (a, b) =>
            (Number(b.isPinned || false) - Number(a.isPinned || false)) ||
            (Number(b.upvotes || 0) - Number(a.upvotes || 0)) ||
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      }
      return next;
    });
  }, [orderParam, updateItem]);

  React.useEffect(() => {
    const handlePostDeleted = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.postId) {
        setListItems((prev) => prev.filter((p) => p.id !== detail.postId));
        removeItem(detail.postId);
      }
    };
    window.addEventListener("post:deleted", handlePostDeleted);
    return () => {
      window.removeEventListener("post:deleted", handlePostDeleted);
    };
  }, [removeItem]);

  const activeBoard = selectedBoard || boardParam;

  // The idea open in the side peek, kept in `?peek=`.
  const { peekSlug, openPeek, closePeek } = useRequestPeek();
  const allItems = React.useMemo(() => [...listItems, ...pages.extra], [listItems, pages.extra]);
  const peekIndex = peekSlug ? allItems.findIndex((p) => p.slug === peekSlug) : -1;
  const peekItem = peekIndex >= 0 ? allItems[peekIndex] : undefined;
  // A vote in the peek remounts that row's button, so it shows the new count.
  const [voteRevisions, setVoteRevisions] = React.useState<Record<string, number>>({});
  const handlePeekVote = React.useCallback(
    (id: string, upvotes: number, hasVoted: boolean) => {
      handleVoteChange(id, upvotes, hasVoted);
      setVoteRevisions((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    },
    [handleVoteChange],
  );

  return (
    <SubdomainListLayout
      subdomain={subdomain}
      slug={slug}
      sidebarPosition={sidebarPosition}
      initialBoards={initialBoards}
      selectedBoard={activeBoard}
      sortBasePath={paginationBasePath}
      sortKeepParams={sortKeepParams}
      hideSubmitButton
    >
      <div>
        <div className="max-md:hidden">
          <IdeaComposer selectedBoard={activeBoard} />
          <IdeaListHeader
            total={totalCount}
            basePath={paginationBasePath}
            keepParams={sortKeepParams}
            leading={
              <Toolbar size="sm" className="w-fit md:hidden">
                <BoardsDropdown slug={slug} initialBoards={initialBoards} selectedBoard={activeBoard} />
              </Toolbar>
            }
          />
        </div>

        {/* On a phone (Paper "Share 2" + "Feed 1e"): one big button to share, search with a
            Filter sheet, and a list that keeps loading as you scroll. */}
        <div className="md:hidden">
          <ShareIdeaButton
            boardSlug={activeBoard}
            className="mb-4 h-12 w-full gap-2 rounded-xl text-base font-semibold"
            iconClassName="size-[18px]"
          />
          <MobileIdeaList
            workspaceSlug={slug}
            items={listItems}
            totalCount={totalCount}
            boards={initialBoards ?? []}
            fixedBoard={selectedBoard}
            linkPrefix={linkPrefix || "/board/p"}
            onVoteChange={handleVoteChange}
            pages={pages}
          />
        </div>

        <div className="has-[[data-page-empty]]:flex has-[[data-page-empty]]:flex-1 has-[[data-page-empty]]:flex-col">
          {searchQuery ? (
            <div className="max-md:hidden">
              <SubdomainActiveSearchHeader query={searchQuery} totalCount={totalCount} />
            </div>
          ) : null}
          {items.length === 0 ? (
            searchQuery ? (
              <SubdomainListEmptyState
                illustration="search"
                title="No results found"
                description="Try different keywords or clear your search."
              />
            ) : selectedStatuses.length > 0 ? (
              <SubdomainListEmptyState
                illustration="search"
                title="No posts found"
                description="Try another roadmap status or clear the filter."
              />
            ) : (
              <EmptyDomainPosts subdomain={subdomain} slug={slug} />
            )
          ) : (
            <div className="flex flex-col max-md:hidden">
              {allItems.map((p) => {
                const postBoard = initialBoards?.find((b) => b.slug === p.boardSlug);
                return (
                  <IdeaRow
                    key={`${p.id}:${voteRevisions[p.id] ?? 0}`}
                    item={p}
                    href={`${linkPrefix || "/board/p"}/${p.slug}`}
                    peeked={p.slug === peekSlug}
                    showBoard={!activeBoard}
                    hidePublicMemberIdentity={postBoard?.hidePublicMemberIdentity ?? false}
                    onOpen={openPeek}
                    onVoteChange={handleVoteChange}
                  />
                );
              })}
            </div>
          )}
        </div>
        {items.length > 0 ? (
          <div className="max-md:hidden">
            <LoadMore
              hasMore={pages.hasMore}
              onLoad={pages.load}
              loading={pages.loading}
              failed={pages.failed}
              onRetry={pages.retry}
              label="Loading more ideas"
            />
          </div>
        ) : null}
      </div>

      <PortalRequestPeek
        slug={peekSlug}
        item={peekItem}
        prevSlug={peekIndex > 0 ? allItems[peekIndex - 1]?.slug : undefined}
        nextSlug={peekIndex >= 0 ? allItems[peekIndex + 1]?.slug : undefined}
        position={
          peekIndex >= 0
            ? `${((page - 1) * pageSize + peekIndex + 1).toLocaleString("en-US")} of ${totalCount.toLocaleString("en-US")}`
            : undefined
        }
        onOpen={openPeek}
        onClose={closePeek}
        onVoteChange={handlePeekVote}
      />
    </SubdomainListLayout>
  );
}
