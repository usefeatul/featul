"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import type { CommentData } from "../../types/comment";
import type { SubdomainRequestDetailData } from "../../types/subdomain";
import { notion } from "@/components/requests/page/notion";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { useDomainBranding } from "./DomainBrandingProvider";
import { DomainSidebar } from "./DomainSidebar";
import { subdomainColumns } from "./layout";
import { PageBar, barTextClass } from "./portal/PageBar";
import { PortalRequestPage } from "./portal/RequestPage";

/** An idea on a page of its own: the same Notion page as the side peek, beside the portal's rail. */
export default function SubdomainRequestDetail({
  post,
  slug,
  workspaceSlug,
  initialComments,
  initialCollapsedIds,
  backLink = "/",
}: {
  post: SubdomainRequestDetailData;
  slug: string;
  workspaceSlug: string;
  initialComments?: CommentData[];
  initialCollapsedIds?: string[];
  backLink?: string;
}) {
  const { sidebarPosition = "right" } = useDomainBranding();
  const listHref = backLink.startsWith("/roadmap") ? `/board/${post.boardSlug}` : backLink;
  const crumb = "truncate rounded-[4px] px-1 py-0.5 transition-colors " + notion.hover;

  const leading = (
    <nav aria-label="Breadcrumb" className={cn("flex min-w-0 items-center gap-0.5 text-sm leading-[18px]", notion.label)}>
      <Link href="/" className={cn(crumb, "shrink-0")}>
        Feedback
      </Link>
      <span aria-hidden className={notion.placeholder}>/</span>
      <Link href={`/board/${post.boardSlug}`} className={cn(crumb, "shrink-0")}>
        {post.boardName}
      </Link>
      <span aria-hidden className={cn("max-sm:hidden", notion.placeholder)}>/</span>
      <span aria-current="page" className={cn("min-w-0 truncate px-1 max-sm:hidden", notion.text)}>
        {post.title}
      </span>
    </nav>
  );

  const rail = (
    <aside className="hidden min-w-0 md:block md:pt-1">
      <DomainSidebar selectedBoard={post.boardSlug} />
    </aside>
  );

  return (
    <section className="mb-12 min-w-0">
      <div className={subdomainColumns(sidebarPosition)}>
        {sidebarPosition === "left" ? rail : null}
        <div className="flex min-w-0 flex-col">
          <PortalRequestPage
            post={post}
            workspaceSlug={workspaceSlug}
            initialComments={initialComments}
            initialCollapsedIds={initialCollapsedIds}
            bar={
              <div className="flex min-w-0 items-center gap-1">
                <div className="min-w-0 flex-1">{leading}</div>
                <Link
                  href={`${listHref}?peek=${encodeURIComponent(slug)}`}
                  className={cn(barTextClass, "max-lg:hidden")}
                >
                  <SidePeekIcon />
                  Open in side peek
                </Link>
                <PageBar leading={null} post={post} slug={slug} workspaceSlug={workspaceSlug} className="h-9 bg-transparent px-0 sm:px-0" />
              </div>
            }
          />
        </div>
        {sidebarPosition === "right" ? rail : null}
      </div>
    </section>
  );
}
