"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { Button } from "@featul/ui/components/button";
import { EmptyState } from "@featul/ui/components/empty-state";
import type { IllustrationName } from "@featul/ui/components/illustration";
import type {
  HelpReaderFeedback,
  HelpSearchGap,
  HelpSuggestion,
} from "@featul/api/help/insights";
import type { BrokenLinkReport } from "@featul/api/help/links";
import { expectOk } from "@/hooks/useHelpTree";
import { relativeTime } from "@/lib/time";

type Response = { ok: boolean; json: () => Promise<unknown> };

function useInsight<T>(slug: string, key: string, load: () => Promise<Response>) {
  return useQuery<T>({
    queryKey: ["help-insights", slug, key],
    queryFn: async () => {
      const res = await load();
      await expectOk(res, "Couldn't load this page");
      return (await res.json()) as T;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

function Empty(props: React.ComponentProps<typeof EmptyState>) {
  return (
    <div data-page-empty className="flex flex-1 items-center justify-center">
      <EmptyState {...props} className="py-12" />
    </div>
  );
}

function List({ intro, children }: { intro: string; children: React.ReactNode }) {
  return (
    <div className="pb-10">
      <p className="border-b border-border/60 px-4 pb-2.5 text-xs text-muted-foreground sm:px-6 dark:border-white/[0.07]">
        {intro}
      </p>
      <ul className="m-0 list-none p-0 [&>li+li]:border-t [&>li+li]:border-border/40 dark:[&>li+li]:border-white/6">
        {children}
      </ul>
    </div>
  );
}

/** One clickable row: title on the left, muted details on the right. */
function Row({
  href,
  title,
  subtitle,
  children,
}: {
  href: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-10 items-center gap-3 px-4 py-1.5 transition-colors hover:bg-muted/50 sm:px-6 dark:hover:bg-white/[0.04]"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium leading-5">{title}</span>
          {subtitle ? (
            <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-muted-foreground">
          {children}
        </span>
      </Link>
    </li>
  );
}

const newArticleHref = (slug: string, title: string) =>
  `/workspaces/${slug}/help/new?title=${encodeURIComponent(title)}`;
const editHref = (slug: string, id: string) => `/workspaces/${slug}/help/${id}/edit`;

/** Loading and error states, drawn with the page's own illustration. */
function pending(
  query: { isPending: boolean; error: Error | null },
  illustration: IllustrationName,
  loading = "Loading…",
) {
  if (query.error) {
    return <Empty illustration={illustration} title="Couldn’t load this page" description={query.error.message} />;
  }
  if (query.isPending) return <Empty illustration={illustration} title={loading} />;
  return null;
}

export function HelpSuggestions({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ items: HelpSuggestion[] }>(workspaceSlug, "suggestions", () =>
    client.help.suggestions.$get({ slug: workspaceSlug }),
  );
  if (!query.data) return pending(query, "book");
  if (query.data.items.length === 0) {
    return (
      <Empty
        illustration="book"
        title="No suggestions yet"
        description="When you ship something your help center doesn’t cover, it shows up here."
      />
    );
  }
  return (
    <List intro="You shipped these, but no article covers them yet. Pick one to start writing.">
      {query.data.items.map((item) => (
        <Row
          key={`${item.source}-${item.id}`}
          href={newArticleHref(workspaceSlug, item.title)}
          title={item.title}
        >
          {item.source === "request" ? (
            <span>{`Completed request · ${item.votes} ${item.votes === 1 ? "vote" : "votes"}`}</span>
          ) : (
            <span>Changelog</span>
          )}
        </Row>
      ))}
    </List>
  );
}

export function HelpReaderVotes({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ items: HelpReaderFeedback[] }>(workspaceSlug, "feedback", () =>
    client.help.readerFeedback.$get({ slug: workspaceSlug }),
  );
  if (!query.data) return pending(query, "feedback");
  const analytics = (
    <Link
      href={`/workspaces/${workspaceSlug}/help/analytics`}
      className="font-medium text-foreground underline underline-offset-2"
    >
      View analytics
    </Link>
  );
  if (query.data.items.length === 0) {
    return (
      <Empty
        illustration="feedback"
        title="No feedback yet"
        description="When readers rate an article as helpful or not, it shows up here."
      >
        <span className="text-[13px]">{analytics}</span>
      </Empty>
    );
  }
  return (
    <>
      <List intro="How readers rated your articles, least helpful first.">
        {query.data.items.map((item) => (
          <Row key={item.id} href={editHref(workspaceSlug, item.id)} title={item.title}>
            <span className="hidden sm:inline">{`${item.views} ${item.views === 1 ? "view" : "views"}`}</span>
            <span>{`${item.helpful} helpful`}</span>
            <span className={item.notHelpful > 0 ? "text-red-500" : undefined}>
              {`${item.notHelpful} not helpful`}
            </span>
          </Row>
        ))}
      </List>
      <p className="px-4 pb-10 text-xs sm:px-6">{analytics}</p>
    </>
  );
}

export function HelpSearchGaps({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ allowed: boolean; items: HelpSearchGap[] }>(workspaceSlug, "gaps", () =>
    client.help.searchGaps.$get({ slug: workspaceSlug }),
  );
  if (!query.data) return pending(query, "searchGaps");
  if (!query.data.allowed) {
    return (
      <Empty
        illustration="searchGaps"
        title="See what visitors can’t find"
        description="Search gaps are included in the Professional plan."
      >
        <Button asChild className="px-4">
          <Link href={`/workspaces/${workspaceSlug}/settings/billing`}>View plans</Link>
        </Button>
      </Empty>
    );
  }
  if (query.data.items.length === 0) {
    return (
      <Empty
        illustration="searchGaps"
        title="No empty searches"
        description="Every search in the last 90 days found at least one article."
      />
    );
  }
  return (
    <List intro="Searches from the last 90 days that found nothing. Pick one to write the answer.">
      {query.data.items.map((gap) => (
        <Row key={gap.query} href={newArticleHref(workspaceSlug, gap.query)} title={gap.query}>
          <span>{`${gap.count} ${gap.count === 1 ? "search" : "searches"}`}</span>
          <span className="hidden w-16 text-right sm:inline">
            {relativeTime(new Date(`${gap.lastDay}T00:00:00Z`).toISOString())}
          </span>
        </Row>
      ))}
    </List>
  );
}

export function HelpBrokenLinks({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<BrokenLinkReport>(workspaceSlug, "links", () =>
    client.help.brokenLinks.$get({ slug: workspaceSlug }),
  );
  if (!query.data) return pending(query, "brokenLink", "Checking your links…");
  const { links, checked, skipped } = query.data;
  const summary = `Checked ${checked} ${checked === 1 ? "link" : "links"}${
    skipped > 0 ? `, ${skipped} more not checked` : ""
  }.`;
  if (links.length === 0) {
    return (
      <Empty
        illustration="brokenLink"
        title="No broken links"
        description={
          checked === 0
            ? "Links you add to your articles are checked here."
            : skipped > 0
              ? summary
              : `All ${checked} ${checked === 1 ? "link" : "links"} in your articles work.`
        }
      />
    );
  }
  return (
    <List intro={`${summary} Open an article to fix its links.`}>
      {links.map((link) => (
        <Row
          key={`${link.articleId}-${link.href}`}
          href={editHref(workspaceSlug, link.articleId)}
          title={link.articleTitle}
          subtitle={link.href || "(empty)"}
        >
          <span className="text-red-500">{link.reason}</span>
        </Row>
      ))}
    </List>
  );
}
