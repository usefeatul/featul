import { getServerSession } from "@featul/auth/session"
import { getDashboardDesign } from "@/lib/dashboard/server"
import { getWorkspaceBySlug, getWorkspacePosts, getWorkspacePostStatusTotals, normalizeStatus } from "@/lib/workspace"
import { toRequestItemData } from "@/lib/request/item"
import {
  normalizeSlugList,
  parsePositiveIntSearchParam,
} from "@/utils/search/params"
import type { RequestItemData } from "@/types/request"
import { parseRequestFiltersFromRecord } from "@/utils/request/filters"
import { boardSlugsForSearch } from "@featul/api/post/search"
import { REQUEST_BATCH_SIZE } from "@/lib/request/pagination"
import { DEFAULT_REQUEST_STATUSES } from "@/lib/request/statuses"

export type RequestsSearchParams = {
  status?: string | string[]
  board?: string | string[]
  tag?: string | string[]
  author?: string | string[]
  order?: string
  search?: string
  page?: string | string[]
}

export type RequestsPageData = {
  slug: string
  rows: RequestItemData[]
  totalCount: number
  statusTotals: Record<string, number>
  page: number
  pageSize: number
  statusFilter: string[]
  boardSlugs: string[]
  tagSlugs: string[]
  search: string
  isWorkspaceOwner: boolean
}

/** Paginated dashboard requests; defaults statuses when none are selected. */
export async function loadRequestsPageData({
  slug,
  searchParams,
  offset: requestedOffset,
}: {
  slug: string
  searchParams?: RequestsSearchParams
  offset?: number
}): Promise<RequestsPageData | null> {
  const sp = searchParams ?? {}

  // Session check (non-blocking, page is still viewable without auth)
  let userId: string | null = null
  try {
    const session = await getServerSession()
    userId = session?.user?.id || null
  } catch {
    // Ignore session errors; page is still viewable
  }


  const ws = await getWorkspaceBySlug(slug)
  if (!ws) return null

  const isOwner = userId === ws.ownerId

  // Parse filter parameters
  const { status: statusRaw, board: boardRaw, tag: tagRaw, author: authorIds, order, search } =
    parseRequestFiltersFromRecord(sp)

  // Pagination
  const pageSize = REQUEST_BATCH_SIZE
  const page = parsePositiveIntSearchParam(sp.page)
  const offset = requestedOffset ?? (page - 1) * pageSize

  // Process status filter (use defaults if none provided)
  const statusFilter = statusRaw.map(normalizeStatus)
  if (statusFilter.length === 0) {
    statusFilter.push(...DEFAULT_REQUEST_STATUSES)
  }

  // Process board/tag filters (clear boards when searching)
  const boardSlugs = boardSlugsForSearch(search, normalizeSlugList(boardRaw))
  const tagSlugs = normalizeSlugList(tagRaw)

  // Fetch data
  const [rows, statusTotals] = await Promise.all([
    getWorkspacePosts(slug, {
      statuses: statusFilter,
      boardSlugs,
      tagSlugs,
      order,
      search,
      limit: pageSize,
      offset,
      includeReportCounts: isOwner,
      authorIds,
      groupByStatus: (await getDashboardDesign()) !== "classic",
    }),
    getWorkspacePostStatusTotals(slug, {
      statuses: statusFilter,
      boardSlugs,
      tagSlugs,
      search,
      authorIds,
    }),
  ])
  const totalCount = Object.values(statusTotals).reduce((sum, count) => sum + count, 0)

  return {
    slug,
    rows: rows.map(toRequestItemData),
    totalCount,
    statusTotals,
    page,
    pageSize,
    statusFilter,
    boardSlugs,
    tagSlugs,
    search,
    isWorkspaceOwner: isOwner,
  }
}
