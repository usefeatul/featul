import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { QuerySeed } from "@/components/global/QuerySeed"
import MemberPage from "@/components/members/MemberPage"
import {
  loadMemberActivity,
  loadMemberHeatmap,
  loadMemberStats,
  loadMemberTable,
} from "@/lib/member/server"
import { teamQueryKeys } from "@/lib/team/keys"
import { requireSignedInUser } from "@/lib/auth/server"
import { createPageMetadata } from "@/lib/seo"

export const revalidate = 30

type Props = { params: Promise<{ slug: string; userId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, userId } = await params
  return createPageMetadata({
    title: "Member details",
    description: "Workspace member details",
    path: `/workspaces/${slug}/members/${userId}`,
    indexable: false,
  })
}

export default async function MemberDetailPage({ params }: Props) {
  const { slug, userId } = await params
  const user = await requireSignedInUser(`/workspaces/${slug}/members/${userId}`)
  const [{ stats: initialStats, topPosts: initialTopPosts }, initialActivity] =
    await Promise.all([
      loadMemberStats(slug, userId, user.id),
      loadMemberActivity(slug, userId, user.id),
    ])

  const [table, slots] = await Promise.all([
    loadMemberTable(slug, user.id),
    loadMemberHeatmap(slug, userId, user.id),
  ])
  if (!table) notFound()
  return (
    <>
      <QuerySeed
        entries={[
          { queryKey: teamQueryKeys.directory(slug), data: table.directory },
          { queryKey: teamQueryKeys.memberCounts(slug), data: table.counts },
          { queryKey: teamQueryKeys.memberActivitySlots(slug, userId), data: slots },
        ]}
      />
      <MemberPage
        key={userId}
        workspaceSlug={slug}
        userId={userId}
        initialStats={{ stats: initialStats, topPosts: initialTopPosts }}
        initialActivity={initialActivity}
      />
    </>
  )
}
