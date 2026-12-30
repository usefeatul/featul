"use client";

import React from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { HelpSuggestion } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, BulbIcon, ChangelogIcon, Copy, ExternalLink, WriteIcon } from "@/components/global/icons";
import {
  Callout,
  InlineTable,
  PeekDivider,
  PropList,
  PropRow,
  Quote,
  StatusTag,
  Tag,
  emptyValue,
  textActionClass,
} from "@/components/global/peek/blocks";
import { CalendarPropIcon, DocPropIcon, LinkPropIcon, VotesPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import StatusIcon from "@/components/requests/StatusIcon";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, InsightHead, InsightTable, primaryToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, newArticleHref, failed, shortDay, useInsight } from "./data";

const keyOf = (item: HelpSuggestion) => `${item.source}-${item.id}`;

const sourceHref = (slug: string, item: HelpSuggestion) =>
  item.source === "changelog"
    ? `/workspaces/${slug}/changelog/${item.id}/edit`
    : `/workspaces/${slug}/requests/${item.slug}`;

function SuggestionPeek({ slug, item, controls }: { slug: string; item: HelpSuggestion; controls: PeekControls }) {
  const changelog = item.source === "changelog";
  const people = item.votes === 1 ? "1 person" : `${item.votes} people`;
  return (
    <InsightPeek
      label="Suggestion"
      controls={controls}
      title={item.title}
      actions={
        <Link href={newArticleHref(slug, item.title)} className={textActionClass}>
          Write article
        </Link>
      }
      menu={[
        {
          label: changelog ? "Open changelog entry" : "Open request",
          icon: <ExternalLink className="size-4" />,
          href: sourceHref(slug, item),
        },
        { label: "Copy title", icon: <Copy className="size-4" />, copy: item.title },
      ]}
    >
      <PropList label="Suggestion properties">
        <PropRow icon={<LinkPropIcon />} label="Source">
          <Tag className={notionChip[changelog ? "purple" : "green"].chip}>{changelog ? "Changelog" : "Completed request"}</Tag>
        </PropRow>
        <PropRow icon={<CalendarPropIcon />} label="Shipped">
          {item.shippedAt ? longDate.format(new Date(item.shippedAt)) : emptyValue}
        </PropRow>
        <PropRow icon={<VotesPropIcon />} label="Votes">
          <span className="tabular-nums">{item.votes}</span>
        </PropRow>
        <PropRow icon={<DocPropIcon />} label="Help article">
          {emptyValue}
        </PropRow>
      </PropList>
      <PeekDivider />
      <Callout tone="yellow" icon={<AlertCircle />}>
        {item.votes > 0
          ? `${people} asked for this and it shipped, but no help article explains it yet.`
          : "This shipped, but no help article explains it yet."}
      </Callout>

      <section className="flex flex-col gap-2">
        <h3 className={cn("m-0 text-base font-semibold", notion.text)}>What shipped</h3>
        {item.excerpt ? <Quote>{item.excerpt}</Quote> : null}
        <Link href={sourceHref(slug, item)} className={cn("inline-flex w-fit max-w-full items-center gap-2 text-sm", notion.text)}>
          {changelog ? (
            <ChangelogIcon aria-hidden className={cn("size-4 shrink-0", notion.icon)} />
          ) : (
            <StatusIcon status="completed" className="size-4 shrink-0" />
          )}
          <span className={cn("truncate", notion.link)}>{item.title}</span>
        </Link>
      </section>

      {changelog && item.requests.length > 0 ? (
        <section className="flex flex-col gap-1.5">
          <h3 className={cn("m-0 text-base font-semibold", notion.text)}>
            Requests behind it <span className={cn("pl-1 text-sm font-normal", notion.faint)}>{item.requests.length}</span>
          </h3>
          <InlineTable
            columns={[{ label: "Request" }, { label: "Status", width: 130 }, { label: "Votes", width: 72 }]}
            rows={item.requests.map((request) => ({
              key: request.id,
              cells: [
                <Link key="title" href={`/workspaces/${slug}/requests/${request.slug}`} className="truncate hover:underline">
                  {request.title}
                </Link>,
                <StatusTag key="status" status={request.status} />,
                <span key="votes" className="tabular-nums">{request.votes}</span>,
              ],
            }))}
          />
        </section>
      ) : null}
    </InsightPeek>
  );
}

export default function Suggestions({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<{ items: HelpSuggestion[] }>(workspaceSlug, "suggestions", () =>
    client.help.suggestions.$get({ slug: workspaceSlug }),
  );
  const items = query.data?.items ?? [];
  const action = (
    <Link href={`/workspaces/${workspaceSlug}/help/new`} className={primaryToolClass}>
      New article
    </Link>
  );

  if (!query.data || items.length === 0) {
    return (
      <>
        <InsightHead title="Suggestions" Icon={BulbIcon} action={action} />
        {query.data ? (
          <Empty
            illustration="book"
            title="No suggestions yet"
            description="When you ship something your help center doesn’t cover, it shows up here."
          />
        ) : (
          failed(query, "book")
        )}
      </>
    );
  }

  const row = (item: HelpSuggestion): InsightRow => ({
    key: keyOf(item),
    title: item.title,
    icon:
      item.source === "changelog" ? (
        <ChangelogIcon aria-hidden className={cn("size-3.5 shrink-0", notion.icon)} />
      ) : (
        <StatusIcon status="completed" className="size-3.5 shrink-0" />
      ),
    href: newArticleHref(workspaceSlug, item.title),
    action: { label: "Write", Icon: WriteIcon, href: newArticleHref(workspaceSlug, item.title) },
    cells: [
      <span key="shipped" className={cn("truncate", item.shippedAt ? notion.label : notion.placeholder)}>
        {item.shippedAt ? shortDay(item.shippedAt) : "–"}
      </span>,
      <span key="votes" className={cn("ml-auto tabular-nums", item.votes === 0 && notion.placeholder)}>
        {item.votes || "–"}
      </span>,
    ],
    sort: { shipped: item.shippedAt ? Date.parse(item.shippedAt) : 0, votes: item.votes },
  });

  return (
    <InsightTable
      title="Suggestions"
      Icon={BulbIcon}
      action={action}
      column={{ label: "Suggestion", Icon: DocPropIcon }}
      columns={[
        { label: "Shipped", Icon: CalendarPropIcon, className: "peek-fold hidden w-[150px] shrink-0 sm:flex" },
        { label: "Votes", Icon: VotesPropIcon, className: "flex w-[108px] shrink-0 justify-end" },
      ]}
      sorts={[
        { id: "default", label: "Suggested order" },
        { id: "shipped", label: "Newest shipped" },
        { id: "votes", label: "Most votes" },
      ]}
      groups={[
        {
          key: "changelog",
          label: "In the changelog",
          color: "blue",
          icon: <ChangelogIcon aria-hidden className="size-3 shrink-0" />,
          position: "in the changelog",
          rows: items.filter((item) => item.source === "changelog").map(row),
        },
        {
          key: "request",
          label: "Completed requests",
          color: "green",
          position: "completed requests",
          rows: items.filter((item) => item.source === "request").map(row),
        },
      ]}
      footer={<FooterCount label="Count" value={items.length} />}
      renderPeek={(key, controls) => {
        const item = items.find((candidate) => keyOf(candidate) === key);
        return item ? <SuggestionPeek slug={workspaceSlug} item={item} controls={controls} /> : null;
      }}
    />
  );
}
