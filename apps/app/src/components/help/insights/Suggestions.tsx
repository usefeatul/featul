"use client";

import React from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { HelpSuggestion } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { ChangelogIcon, Copy, ExternalLink, WriteIcon } from "@/components/global/icons";
import { Tag, textActionClass } from "@/components/global/peek/blocks";
import { CalendarPropIcon, DocPropIcon, VotesPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import StatusIcon from "@/components/requests/StatusIcon";
import { statusLabel } from "@/lib/roadmap";
import { Property, Section } from "../notion/analytics";
import { Moment, MomentDetail, NextStep, StepRow, StepToggle } from "../notion/moments";
import { DetailProperty, blueButtonClass, chip } from "../notion/step-parts";
import { dayLabel } from "../notion/trends";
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
  const requests = item.requests.length;
  const [writeOpen, setWriteOpen] = React.useState(false);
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
      <dl className={cn("m-0 flex flex-col", notion.font)}>
        <Property label="Source">
          <Tag className={notionChip[changelog ? "purple" : "green"].chip}>{changelog ? "Changelog" : "Completed request"}</Tag>
        </Property>
        <Property label="Shipped">
          {item.shippedAt ? longDate.format(new Date(item.shippedAt)) : <span className={notion.placeholder}>–</span>}
        </Property>
        <Property label="Votes">
          <span className="flex min-w-0 items-center gap-2">
            <span className="font-semibold tabular-nums">{item.votes}</span>
            {changelog && requests ? (
              <span className={cn("truncate", notion.faint)}>
                across {requests} {requests === 1 ? "request" : "requests"}
              </span>
            ) : null}
          </span>
        </Property>
        <Property label="Help article">
          <span className={notion.placeholder}>None yet</span>
        </Property>
      </dl>

      <div className={cn("border-t", notion.divider)} />

      <div className={notion.font}>
        <ol className="m-0 flex list-none flex-col p-0">
          <Moment
            glyph={changelog ? "megaphone" : "flag"}
            tone={changelog ? "blue" : "green"}
            title={
              <Link href={sourceHref(slug, item)} className={notion.link}>
                {changelog ? "Shipped in the changelog" : "Request completed"}
              </Link>
            }
            aside={item.shippedAt ? dayLabel(item.shippedAt.slice(0, 10)) : undefined}
          >
            <MomentDetail>{item.excerpt ?? item.title}</MomentDetail>
          </Moment>
          <Moment glyph="doc" tone="gray" title="No help article yet">
            <MomentDetail>
              {item.votes > 0 ? `${people} asked for this, and nothing in the help center explains it.` : "Nothing in the help center explains it."}
            </MomentDetail>
          </Moment>
        </ol>

        <NextStep>
          <StepToggle
            glyph="pencil"
            tone="purple"
            title="Write the article"
            reason={item.votes > 0 ? `So the ${people === "1 person" ? "person" : people} who asked can find how it works` : "So readers can find how it works"}
            open={writeOpen}
            onOpenChange={setWriteOpen}
          >
            <DetailProperty icon="page" label="Title">
              <span className={cn("truncate", notion.text)}>{item.title}</span>
            </DetailProperty>
            {item.votes > 0 ? (
              <DetailProperty icon="thumb" label="Asked by">
                <span className={chip("gray")}>{people}</span>
                {changelog && requests ? (
                  <span className={chip("gray")}>
                    {requests} {requests === 1 ? "request" : "requests"}
                  </span>
                ) : null}
              </DetailProperty>
            ) : null}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href={newArticleHref(slug, item.title)} className={blueButtonClass}>
                Start the article
              </Link>
            </div>
            <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>It opens a new article with this title.</p>
          </StepToggle>
          <StepRow
            glyph={changelog ? "megaphone" : "flag"}
            tone={changelog ? "blue" : "green"}
            title={changelog ? "Open the changelog post" : "Open the request"}
            reason={item.title}
            href={sourceHref(slug, item)}
          />
        </NextStep>

        {changelog && requests > 0 ? (
          <Section title="Requests behind it" count={requests} initiallyOpen>
            <ul className="m-0 flex list-none flex-col p-0">
              {item.requests.map((request) => (
                <li key={request.id}>
                  <Link
                    href={`/workspaces/${slug}/requests/${request.slug}`}
                    className={cn("-mx-1.5 flex h-[34px] items-center gap-2.5 rounded-[4px] px-1.5 text-sm", notion.hover)}
                  >
                    <StatusIcon status={request.status ?? "pending"} className="size-3.5 shrink-0" />
                    <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{request.title}</span>
                    <span className={cn("shrink-0 text-[13px]", notion.label)}>{statusLabel(request.status ?? "pending")}</span>
                    <span className={cn("w-11 shrink-0 text-right text-[13px] tabular-nums", notion.label)}>▲ {request.votes}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </div>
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
        <InsightHead title="Suggestions" action={action} />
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
