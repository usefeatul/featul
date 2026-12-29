import { cookies } from "next/headers"
import { REQUEST_PANEL_COOKIE } from "@/lib/request/panel"
import { PANEL_WIDTH_COOKIES, parsePanelWidth } from "@/lib/panel"
import { notFound } from "next/navigation"
import RequestDetail from "@/components/requests/RequestDetail"
import { resolveSearchParams } from "@/utils/search/params"
import { loadRequestDetailPageData, type RequestDetailSearchParams } from "./data"
import { loadRequestsPageData } from "../data"
import { getDashboardDesign } from "@/lib/dashboard/server"

export const revalidate = 0

import { createPageMetadata } from "@/lib/seo"

export const metadata = createPageMetadata({
  title: "Request",
  description: "Request details",
})

type Props = { params: Promise<{ slug: string; post: string }>; searchParams?: Promise<RequestDetailSearchParams> }

export default async function RequestDetailPage({ params, searchParams }: Props) {
  const { slug, post: postSlug } = await params

  const sp = await resolveSearchParams(searchParams)
  const cookieStore = await cookies()
  const initialPanelOpen = cookieStore.get(REQUEST_PANEL_COOKIE)?.value === "true"

  // Only the classic page has the request list beside it.
  const classic = (await getDashboardDesign()) === "classic"
  const [data, navigatorData] = await Promise.all([
    loadRequestDetailPageData({
      workspaceSlug: slug,
      postSlug,
      searchParams: sp,
    }),
    classic
      ? loadRequestsPageData({
          slug,
          searchParams: sp,
          offset: 0,
        })
      : null,
  ])

  if (!data) return notFound()

  return (
    <RequestDetail
      post={data.post}
      postSlug={postSlug}
      initialPanelOpen={initialPanelOpen}
      initialPanelWidth={parsePanelWidth(cookieStore.get(PANEL_WIDTH_COOKIES.requests)?.value)}
      initialNavigatorPage={navigatorData ? {
        items: navigatorData.rows,
        nextOffset: navigatorData.rows.length,
        totalCount: navigatorData.totalCount,
        hasMore: navigatorData.rows.length > 0 && navigatorData.rows.length < navigatorData.totalCount,
      } : undefined}
      workspaceSlug={data.workspaceSlug}
      initialComments={data.initialComments}
      initialActivity={data.initialActivity}
      initialCollapsedIds={data.initialCollapsedIds}
      navigation={data.navigation}
    />
  )
}
