export const revalidate = 30

import type { Metadata } from "next"
import { createWorkspaceSectionMetadata } from "@/lib/seo"
import { getRoadmapTimeline } from "@/lib/roadmap-timeline.server"
import { resolveSearchParams } from "@/utils/search/params"
import { SubdomainActiveSearchHeader } from "@/components/subdomain/SubdomainActiveSearchHeader"
import { PortalPageHeader } from "@/components/subdomain/PortalPageHeader"
import { PoweredBy } from "@/components/subdomain/PoweredBy"
import { ShareIdeaButton } from "@/components/subdomain/ShareIdeaButton"
import { RoadmapTimeline } from "@/components/subdomain/roadmap/RoadmapTimeline"

export async function generateMetadata({ params }: { params: Promise<{ subdomain: string }> }): Promise<Metadata> {
  const { subdomain } = await params
  return createWorkspaceSectionMetadata(subdomain, "roadmap")
}

export default async function RoadmapPage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string }>
  searchParams?: Promise<{ search?: string }>
}) {
  const { subdomain } = await params
  const sp = (await resolveSearchParams(searchParams)) ?? {}
  const search = (sp.search || "").trim()

  const timeline = await getRoadmapTimeline(subdomain, { search: search || undefined })
  const matched = timeline.rows.length + timeline.unscheduled.length

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PortalPageHeader />
        <ShareIdeaButton className="mb-4 w-full sm:w-auto" />
      </div>
      {search ? (
        <div className="mb-4 overflow-hidden rounded-xl border border-border/60 bg-card dark:border-white/[0.07]">
          <SubdomainActiveSearchHeader query={search} totalCount={matched} />
        </div>
      ) : null}
      <RoadmapTimeline data={timeline} />
      {/* Pinned to the bottom of the page, however short the timeline is. */}
      <PoweredBy className="mt-auto pt-10" />
    </section>
  )
}
