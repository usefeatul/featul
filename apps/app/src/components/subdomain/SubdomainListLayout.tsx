"use client"

import React from "react"
import { DomainSidebar } from "./DomainSidebar"
import { PortalPageHeader } from "./PortalPageHeader"
import { PoweredBy } from "./PoweredBy"
import { ShareIdeaButton } from "./ShareIdeaButton"
import { subdomainColumns } from "./layout"

type SubdomainListLayoutProps = {
  subdomain: string
  slug: string
  sidebarPosition?: "left" | "right"
  children: React.ReactNode
  hideSubmitButton?: boolean
  hideBoards?: boolean
  /** Single full-width column with no navigation rail (changelog list). */
  hideSidebar?: boolean
  initialBoards?: Array<{ id: string; name: string; slug: string; postCount?: number }>
  selectedBoard?: string
  sortBasePath?: string
  sortKeepParams?: string[]
  /** Buttons beside the page title, such as the changelog's RSS and Subscribe. */
  headerActions?: React.ReactNode
}

/** Two-column portal list: page heading and content beside a sticky navigation rail. */
export function SubdomainListLayout({
  sidebarPosition = "right",
  children,
  hideSubmitButton,
  hideBoards,
  hideSidebar,
  selectedBoard,
  headerActions,
}: SubdomainListLayoutProps) {
  if (hideSidebar) {
    return (
      <section className="flex flex-1 flex-col">
        <PortalPageHeader actions={headerActions} />
        <div className="flex flex-1 flex-col">{children}</div>
        <PoweredBy className="mt-auto pt-10" />
      </section>
    )
  }
  const grid = subdomainColumns(sidebarPosition)
  const rail = (
    <aside className="peek-fold hidden min-w-0 md:block md:pt-1">
      <DomainSidebar selectedBoard={selectedBoard} hideBoards={hideBoards} />
    </aside>
  )
  return (
    <section className="flex flex-1 flex-col">
      <div className={`${grid} flex-1`}>
        {sidebarPosition === "left" ? rail : null}
        <div className="flex min-w-0 flex-col self-stretch">
          <PortalPageHeader actions={headerActions} />
          {/* The feedback list has its own composer, so it goes without. */}
          {!hideSubmitButton ? <ShareIdeaButton className="mb-4 w-full md:hidden" /> : null}
          <div className="flex flex-1 flex-col has-[[data-page-empty]]:flex-1 [&>div:has([data-page-empty])]:flex [&>div:has([data-page-empty])]:flex-1 [&>div:has([data-page-empty])]:flex-col">
            {children}
          </div>
          <PoweredBy className="md:hidden" />
        </div>
        {sidebarPosition === "right" ? rail : null}
      </div>
    </section>
  )
}
