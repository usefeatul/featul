import type { QueryClient } from "@tanstack/react-query";
import { loadRequestPeek } from "@/lib/requests.actions";
import type { RequestDetailData, RequestItemData } from "@/types/request";

/**
 * One cache for a request's page data, shared by the side peek and the full
 * page. Whatever has already loaded a request (a hover, the peek, the full
 * page) leaves it here, so opening it again shows at once and refreshes quietly.
 */
export type RequestPageData = NonNullable<Awaited<ReturnType<typeof loadRequestPeek>>>;

const ROOT = "request-peek";

/** listQuery is the list's filters, which decide the prev/next neighbours. */
export function requestPageKey(workspaceSlug: string, slug: string, listQuery = "") {
  return [ROOT, workspaceSlug, slug, listQuery] as const;
}

export function requestPageQuery(workspaceSlug: string, slug: string, listQuery = "") {
  return {
    queryKey: requestPageKey(workspaceSlug, slug, listQuery),
    queryFn: () => loadRequestPeek({ slug: workspaceSlug, postSlug: slug, query: listQuery }),
  };
}

/** Recently fetched data counts as current, so a hover then a click is one request. */
export const REQUEST_PAGE_FRESH_MS = 30_000;

export function prefetchRequestPage(
  queryClient: QueryClient,
  workspaceSlug: string,
  slug: string,
  listQuery = "",
) {
  return queryClient.prefetchQuery({
    ...requestPageQuery(workspaceSlug, slug, listQuery),
    staleTime: REQUEST_PAGE_FRESH_MS,
  });
}

/** The newest data held for a request under any list filters. */
export function cachedRequestPage(
  queryClient: QueryClient,
  workspaceSlug: string,
  slug: string,
): RequestPageData | undefined {
  let newest: RequestPageData | undefined;
  let newestAt = -1;
  for (const [key, data] of queryClient.getQueriesData<RequestPageData | null>({
    queryKey: [ROOT, workspaceSlug, slug],
  })) {
    if (!data) continue;
    const at = queryClient.getQueryState(key)?.dataUpdatedAt ?? 0;
    if (at > newestAt) {
      newest = data;
      newestAt = at;
    }
  }
  return newest;
}

/** Marks a request's data out of date without refetching, so its next open refreshes it. */
export function markRequestPageStale(queryClient: QueryClient, workspaceSlug: string, slug: string) {
  void queryClient.invalidateQueries({ queryKey: [ROOT, workspaceSlug, slug], refetchType: "none" });
}

/** Markdown-looking descriptions render as markdown in the preview, as the saved page will. */
const MARKDOWN_HINT = /(^|\n)\s*(#{1,3}\s|[-*+]\s|\d+\.\s|>\s|```)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/;

/**
 * The page as far as its list row knows it: title, status, board, tags, author,
 * votes and description. The side peek shows this the moment a row is opened,
 * and swaps in the full data (comments, voters, merges) when it lands.
 */
export function requestPreviewFromItem(item: RequestItemData): RequestDetailData {
  const content = item.content ?? null;
  return {
    id: item.id,
    title: item.title,
    content,
    image: item.image,
    upvotes: item.upvotes,
    commentCount: item.commentCount,
    roadmapStatus: item.roadmapStatus,
    publishedAt: item.publishedAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt ?? null,
    boardName: item.boardName,
    boardSlug: item.boardSlug,
    isPrivate: item.isPrivate,
    hasVoted: item.hasVoted,
    role: item.role,
    isOwner: item.isOwner,
    isFeatul: item.isFeatul,
    isOnboarding: item.isOnboarding,
    tags: item.tags,
    reportCount: item.reportCount,
    author: item.isAnonymous ? null : { name: item.authorName ?? null, image: item.authorImage ?? null, email: null },
    authorPhoto: item.authorImage ?? null,
    metadata: content && MARKDOWN_HINT.test(content) ? { format: "markdown" } : null,
  };
}
