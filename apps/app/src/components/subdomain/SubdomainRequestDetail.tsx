"use client";

import React from "react";
import type { CommentData } from "../../types/comment";
import type { SubdomainRequestDetailData } from "../../types/subdomain";
import { PoweredBy } from "./PoweredBy";
import { PageBar } from "./portal/PageBar";
import { PageStrip, stripBarClass, stripShareClass } from "./portal/PageStrip";
import { PortalRequestPage } from "./portal/RequestPage";

/** An idea on a page of its own: the same Notion page as the side peek, centred, with nothing beside it,
 * under the strip that runs along the navbar. */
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
  const listHref = backLink.startsWith("/roadmap") ? "/roadmap" : backLink;
  const backLabel = listHref.startsWith("/roadmap") ? "roadmap" : "feedback";

  return (
    <section className="mb-12 min-w-0">
      <PortalRequestPage
        post={post}
        workspaceSlug={workspaceSlug}
        initialComments={initialComments}
        initialCollapsedIds={initialCollapsedIds}
        bar={
          <PageStrip backHref={listHref} backLabel={`Back to ${backLabel}`} peekHref={`${listHref}?peek=${encodeURIComponent(slug)}`}>
            <PageBar
              leading={null}
              post={post}
              slug={slug}
              workspaceSlug={workspaceSlug}
              className={stripBarClass}
              shareClassName={stripShareClass}
            />
          </PageStrip>
        }
      />
      {/* The rail used to carry this; the page keeps it now that the rail is gone. */}
      <PoweredBy className="pt-16" />
    </section>
  );
}
