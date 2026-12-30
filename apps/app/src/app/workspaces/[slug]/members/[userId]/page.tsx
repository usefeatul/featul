import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { QuerySeed } from "@/components/global/QuerySeed"
import MemberPage from "@/components/members/MemberPage"
import MemberDetail from "@/components/team/MemberDetail"
import { getDashboardDesign } from "@/lib/dashboard/server"
import {
  loadMemberActivity,
  loadMemberHeatmap,
  loadMemberStats,
  loadMemberTable,
} from "@/lib/member/server"
import { teamQueryKeys } from "@/lib/team/keys"
import { requireSignedInUser } from "@/lib/auth/server"
import { createPageMetadata } from "@/lib/seo"
import { getSettingsInitialData } from "@/lib/workspace"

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

  if ((await getDashboardDesign()) !== "classic") {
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

  const settings = await getSettingsInitialData(slug, user.id, "team")
  const initialMembers = settings.initialTeam?.members ?? []
  const initialMember = initialMembers.find((member) => member.userId === userId)

  return (
    <MemberDetail
      slug={slug}
      userId={userId}
      initialMembers={initialMembers}
      initialMember={initialMember}
      initialStats={initialStats}
      initialTopPosts={initialTopPosts}
      initialActivity={initialActivity}
    />
  )
}
