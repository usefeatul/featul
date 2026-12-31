"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import type { CommentData } from "../../types/comment";
import type { SubdomainRequestDetailData } from "../../types/subdomain";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { PoweredBy } from "./PoweredBy";
import { PageBar, barTextClass } from "./portal/PageBar";
import { PortalRequestPage } from "./portal/RequestPage";

/** An idea on a page of its own: the same Notion page as the side peek, centred, with nothing beside it. */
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
  const listHref = backLink.startsWith("/roadmap") ? `/board/${post.boardSlug}` : backLink;

  return (
    <section className="mb-12 min-w-0">
      <PortalRequestPage
        post={post}
        workspaceSlug={workspaceSlug}
        initialComments={initialComments}
        initialCollapsedIds={initialCollapsedIds}
        bar={
          <div className="flex min-w-0 items-center gap-1">
            <div className="min-w-0 flex-1" />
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
      {/* The rail used to carry this; the page keeps it now that the rail is gone. */}
      <PoweredBy className="pt-16" />
    </section>
  );
}
