import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { QuerySeed } from "@/components/global/QuerySeed"
import MembersTable from "@/components/members/MembersTable"
import MemberList from "@/components/team/MemberList"
import { requireSignedInUser } from "@/lib/auth/server"
import { getDashboardDesign } from "@/lib/dashboard/server"
import { loadMemberTable, seedMember } from "@/lib/member/server"
import { createPageMetadata } from "@/lib/seo"
import { teamQueryKeys } from "@/lib/team/keys"
import { getSettingsInitialData } from "@/lib/workspace"

export const revalidate = 30

type Props = {
  params: Promise<{ slug: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return createPageMetadata({
    title: "Members",
    description: "Workspace members",
    path: `/workspaces/${slug}/members`,
    indexable: false,
  })
}

export default async function MembersPage({ params, searchParams }: Props) {
  const { slug } = await params
  const user = await requireSignedInUser(`/workspaces/${slug}/members`)

  if ((await getDashboardDesign()) === "classic") {
    const data = await getSettingsInitialData(slug, user.id, "team")
    return (
      <section className="-mx-4 bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16">
        <MemberList slug={slug} initialMembers={data.initialTeam?.members ?? []} />
      </section>
    )
  }

  const peek = (await searchParams)?.peek
  // A refresh with the side peek open loads its member with the page.
  const [table, peeked] = await Promise.all([
    loadMemberTable(slug, user.id),
    // On failure the panel asks again itself.
    typeof peek === "string" ? seedMember(slug, peek, user.id).catch(() => []) : [],
  ])
  if (!table) notFound()

  return (
    <section className="-mx-4 bg-background sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <QuerySeed
        entries={[
          { queryKey: teamQueryKeys.directory(slug), data: table.directory },
          { queryKey: teamQueryKeys.memberCounts(slug), data: table.counts },
          ...peeked,
        ]}
      />
      <MembersTable workspaceSlug={slug} />
    </section>
  )
}
