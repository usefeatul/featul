export const revalidate = 30

import type { Metadata } from "next"
import { createWorkspaceSectionMetadata } from "@/lib/seo"
import { getSidebarPositionBySlug } from "@/lib/workspace"
import { client } from "@featul/api/client"
import { ChangelogSubscribeBar } from "@/components/subdomain/changelog/ChangelogSubscribeBar"
import { ChangelogTimeline } from "@/components/subdomain/changelog/ChangelogTimeline"
import { toPortalEntry } from "@/lib/changelog/portal"
import { SubdomainListLayout } from "@/components/subdomain/SubdomainListLayout"
import { PublicRequestPagination } from "@/components/subdomain/PublicRequestPagination"
import { SubdomainListEmptyState } from "@/components/subdomain/SubdomainListEmptyState"
import {
  parsePositiveIntSearchParam,
  resolveSearchParams,
} from "@/utils/search/params"

export async function generateMetadata({ params }: { params: Promise<{ subdomain: string }> }): Promise<Metadata> {
  const { subdomain } = await params
  return createWorkspaceSectionMetadata(subdomain, "changelog")
}

const PAGE_SIZE = 10

export default async function ChangelogPage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string }>
  searchParams?: Promise<{ page?: string }>
}) {
  const { subdomain } = await params
  const sp = (await resolveSearchParams(searchParams)) ?? {}
  const page = parsePositiveIntSearchParam(sp.page)
  const offset = (page - 1) * PAGE_SIZE
  const slug = subdomain
  const sidebarPosition = await getSidebarPositionBySlug(slug)
  const res = await client.changelog.entriesList.$get({ slug, limit: PAGE_SIZE, offset })
  const d = (await res.json()) as { entries?: Array<Record<string, unknown>>; total?: number }
  const entries = (d.entries || []).map(toPortalEntry)
  const totalCount = Number(d.total || entries.length)

  return (
    <SubdomainListLayout
      subdomain={subdomain}
      slug={slug}
      sidebarPosition={sidebarPosition}
      hideBoards
      hideSidebar
      headerActions={<ChangelogSubscribeBar slug={slug} />}
    >
      <div className="flex flex-1 flex-col pt-6">
        {entries.length === 0 ? (
          <div className="flex flex-1 flex-col">
            <SubdomainListEmptyState
              illustration="announcements"
              title="No changelog entries yet"
              description="Check back soon for updates."
            />
          </div>
        ) : (
          <ChangelogTimeline entries={entries} totalCount={totalCount} offset={offset} />
        )}

        <PublicRequestPagination
          page={page}
          pageSize={PAGE_SIZE}
          totalCount={totalCount}
          basePath="/changelog"
          keepParams={[]}
        />
      </div>
    </SubdomainListLayout>
  )
}
