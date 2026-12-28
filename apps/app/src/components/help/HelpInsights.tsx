"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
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

function Message({ children }: { children: React.ReactNode }) {
  return (
    <div data-page-empty className="flex flex-1 items-center justify-center">
      <p className="max-w-sm px-4 py-12 text-center text-sm text-muted-foreground">{children}</p>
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

function pending(query: { isPending: boolean; error: Error | null }, loading = "Loading…") {
  if (query.error) return <Message>{query.error.message}</Message>;
  if (query.isPending) return <Message>{loading}</Message>;
  return null;
}

export function HelpSuggestions({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ items: HelpSuggestion[] }>(workspaceSlug, "suggestions", () =>
    client.help.suggestions.$get({ slug: workspaceSlug }),
  );
  if (!query.data) return pending(query);
  if (query.data.items.length === 0) {
    return (
      <Message>
        Nothing to suggest. Changelog entries and completed requests without an article show up here.
      </Message>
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
  if (!query.data) return pending(query);
  const analytics = (
    <Link
      href={`/workspaces/${workspaceSlug}/help/analytics`}
      className="font-medium text-foreground underline underline-offset-2"
    >
      View analytics
    </Link>
  );
  if (query.data.items.length === 0) {
    return <Message>No votes yet. Readers can rate every published article. {analytics}</Message>;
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
  if (!query.data) return pending(query);
  if (!query.data.allowed) {
    return (
      <Message>
        See what visitors search for and can&apos;t find.{" "}
        <Link
          href={`/workspaces/${workspaceSlug}/settings/billing`}
          className="font-medium text-foreground underline underline-offset-2"
        >
          Available on Professional
        </Link>
      </Message>
    );
  }
  if (query.data.items.length === 0) {
    return <Message>No search gaps in the last 90 days.</Message>;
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
  if (!query.data) return pending(query, "Checking the links in your articles…");
  const { links, checked, skipped } = query.data;
  const summary = `Checked ${checked} ${checked === 1 ? "link" : "links"}${
    skipped > 0 ? `, ${skipped} more not checked` : ""
  }.`;
  if (links.length === 0) return <Message>No broken links. {summary}</Message>;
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
