import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { db, workspace } from "@featul/db"
import { eq } from "drizzle-orm"
import { createWorkspaceSectionMetadata } from "@/lib/seo"
import { getWorkspacePosts, getWorkspacePostsCount, getSidebarPositionBySlug, getWorkspaceBoards } from "@/lib/workspace"
import { readHasVotedForPost } from "@/lib/vote.server"
import { toRequestItemData } from "@/lib/request/item"
import { withPublicVoters } from "@/lib/request/public-voters"
import { MainContent } from "@/components/subdomain/MainContent"
import {
  parsePositiveIntSearchParam,
  parseSortOrderParam,
  resolveSearchParams,
} from "@/utils/search/params"
import type { RequestItemData } from "@/types/request"
import { parseRoadmapStatusFilter } from "@/utils/subdomain/status"

export const revalidate = 0
export const dynamic = "force-dynamic"

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ board?: string }> }): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  return createWorkspaceSectionMetadata(slug, "feedback", { boardSlug: sp.board })
}
const PAGE_SIZE = 20
export default async function SitePage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string; slug: string }>
  searchParams: Promise<{ page?: string; board?: string; status?: string; order?: "newest" | "oldest" | "likes"; search?: string }>
}) {
  const { subdomain, slug } = await params
  const sp = (await resolveSearchParams(searchParams)) ?? {}

  const [ws] = await db
    .select({ id: workspace.id })
    .from(workspace)
    .where(eq(workspace.slug, slug))
    .limit(1)
  if (!ws) notFound()

  const page = parsePositiveIntSearchParam(sp.page)
  const offset = (page - 1) * PAGE_SIZE
  const boardSlug = sp.board || undefined
  const order = parseSortOrderParam(sp.order, "likes")
  const search = (sp.search || "").trim()
  const statuses = parseRoadmapStatusFilter(sp.status)

  const rows = await getWorkspacePosts(slug, {
    statuses,
    order,
    limit: PAGE_SIZE,
    offset,
    boardSlugs: search ? undefined : boardSlug ? [boardSlug] : undefined,
    search: search || undefined,
    publicOnly: true,
  })

  const items: RequestItemData[] = await withPublicVoters(await Promise.all(
    rows.map(async (r) =>
      toRequestItemData({
        ...r,
        hasVoted: await readHasVotedForPost(r.id),
      })
    )
  ))

  const totalCount = await getWorkspacePostsCount(slug, {
    statuses,
    boardSlugs: search ? undefined : boardSlug ? [boardSlug] : undefined,
    search: search || undefined,
    publicOnly: true,
  })
  const sidebarPosition = await getSidebarPositionBySlug(slug)
  const initialBoards = await getWorkspaceBoards(slug)
  return (
    <MainContent
      subdomain={subdomain}
      slug={slug}
      items={items}
      totalCount={totalCount}
      page={page}
      pageSize={PAGE_SIZE}
      sidebarPosition={sidebarPosition}
      initialBoards={initialBoards}
      linkPrefix="/board/p"
    />
  )
}
