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

export async function generateMetadata({ params, _searchParams }: { params: Promise<{ subdomain: string; slug: string }>; _searchParams: Promise<{ board?: string }> }): Promise<Metadata> {
  const { subdomain, slug } = await params
  return createWorkspaceSectionMetadata(subdomain, "feedback", { boardSlug: slug })
}

const PAGE_SIZE = 20

export default async function BoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string; slug: string }>
  searchParams: Promise<{ page?: string; status?: string; order?: "newest" | "oldest" | "likes"; search?: string }>
}) {
  const { subdomain, slug: boardSlug } = await params
  const sp = (await resolveSearchParams(searchParams)) ?? {}

  const [ws] = await db
    .select({ id: workspace.id })
    .from(workspace)
    .where(eq(workspace.slug, subdomain))
    .limit(1)
  if (!ws) notFound()

  const page = parsePositiveIntSearchParam(sp.page)
  const offset = (page - 1) * PAGE_SIZE
  const order = parseSortOrderParam(sp.order, "likes")
  const search = (sp.search || "").trim()
  const statuses = parseRoadmapStatusFilter(sp.status)

  const rows = await getWorkspacePosts(subdomain, {
    statuses,
    order,
    limit: PAGE_SIZE,
    offset,
    boardSlugs: search ? undefined : [boardSlug],
    search: search || undefined,
    publicOnly: true,
  })

  const items: RequestItemData[] = await withPublicVoters(await Promise.all(
    rows.map(async (r) =>
      toRequestItemData({
        ...r,
        hasVoted: await readHasVotedForPost(r.id),
        isOwner: false,
        isFeatul: r.authorId === "featul-founder",
      })
    )
  ))

  const totalCount = await getWorkspacePostsCount(subdomain, {
    statuses,
    boardSlugs: search ? undefined : [boardSlug],
    search: search || undefined,
    publicOnly: true,
  })
  const sidebarPosition = await getSidebarPositionBySlug(subdomain)
  const initialBoards = await getWorkspaceBoards(subdomain)
  return (
    <MainContent
      subdomain={subdomain}
      slug={subdomain}
      items={items}
      totalCount={totalCount}
      page={page}
      pageSize={PAGE_SIZE}
      sidebarPosition={sidebarPosition}
      initialBoards={initialBoards}
      selectedBoard={boardSlug}
      linkPrefix="/board/p"
    />
  )
}
