"use client";

import React from "react";
import type { PortalChangelogEntry } from "@/lib/changelog/portal";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { PageStrip, stripBarClass, stripShareClass } from "../portal/PageStrip";
import { PortalRequestPeek } from "../portal/RequestPeek";
import { ChangelogEntryPage, EntryBar } from "./EntryPage";

/**
 * An update on a page of its own: the same Notion page as the side peek, centred, under the idea
 * page's strip. The ideas it shipped open in the idea side peek beside it, kept in `?peek=`.
 */
export default function SubdomainChangelogDetail({ entry }: { entry: PortalChangelogEntry }) {
  const { peekSlug, openPeek, closePeek } = useRequestPeek();
  const ideas = entry.relatedPosts;
  const peekIndex = peekSlug ? ideas.findIndex((post) => post.slug === peekSlug) : -1;

  return (
    <section className="mb-12 min-w-0">
      <ChangelogEntryPage
        entry={entry}
        peekedIdea={peekSlug}
        onOpenIdea={openPeek}
        bar={
          <PageStrip
            backHref="/changelog"
            backLabel="Back to changelog"
            peekHref={`/changelog?peek=${encodeURIComponent(entry.slug)}`}
          >
            <EntryBar leading={null} entry={entry} slug={entry.slug} className={stripBarClass} shareClassName={stripShareClass} />
          </PageStrip>
        }
      />
      <PortalRequestPeek
        slug={peekSlug}
        prevSlug={peekIndex > 0 ? ideas[peekIndex - 1]?.slug : undefined}
        nextSlug={peekIndex >= 0 ? ideas[peekIndex + 1]?.slug : undefined}
        position={peekIndex >= 0 ? `${peekIndex + 1} of ${ideas.length} shipped` : undefined}
        onOpen={openPeek}
        onClose={closePeek}
      />
    </section>
  );
}
