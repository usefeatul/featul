"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import type { CommentData } from "../../types/comment";
import type { SubdomainRequestDetailData } from "../../types/subdomain";
import { BackIcon } from "@/components/global/icons";
import { peekColumn } from "@/components/global/peek/blocks";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { hasPortalHistory } from "@/lib/portal-history";
import { PoweredBy } from "./PoweredBy";
import { PageBar } from "./portal/PageBar";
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
  const router = useRouter();
  const listHref = backLink.startsWith("/roadmap") ? "/roadmap" : backLink;
  const backLabel = listHref.startsWith("/roadmap") ? "roadmap" : "feedback";

  // Back to where they were, scroll and filters included; a fresh list when they arrived here first.
  const goBack = (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!hasPortalHistory()) return;
    event.preventDefault();
    router.back();
  };

  return (
    <section className="mb-12 min-w-0">
      <PortalRequestPage
        post={post}
        workspaceSlug={workspaceSlug}
        initialComments={initialComments}
        initialCollapsedIds={initialCollapsedIds}
        bar={
          <div className="relative flex min-w-0 items-center gap-1">
            {/* Lined up with the title: the way back, then the side peek. */}
            <div className="pointer-events-none absolute inset-0 flex items-center">
              <div className={cn(peekColumn, "flex items-center gap-0.5")}>
                <BarTip label={`Back to ${backLabel}`}>
                  <Link
                    href={listHref}
                    aria-label={`Back to ${backLabel}`}
                    onClick={goBack}
                    className={cn(barButtonClass, "pointer-events-auto -ml-1.5")}
                  >
                    <BackIcon />
                  </Link>
                </BarTip>
                <BarTip label="Open in side peek">
                  <Link
                    href={`${listHref}?peek=${encodeURIComponent(slug)}`}
                    aria-label="Open in side peek"
                    className={cn(barButtonClass, "pointer-events-auto max-lg:hidden")}
                  >
                    <SidePeekIcon />
                  </Link>
                </BarTip>
              </div>
            </div>
            <div className="min-w-0 flex-1" />
            <PageBar leading={null} post={post} slug={slug} workspaceSlug={workspaceSlug} className="h-9 bg-transparent px-0 sm:px-0" />
          </div>
        }
      />
      {/* The rail used to carry this; the page keeps it now that the rail is gone. */}
      <PoweredBy className="pt-16" />
    </section>
  );
}
