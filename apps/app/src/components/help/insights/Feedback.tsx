"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { HelpFeedbackDetail, HelpReaderFeedback } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, AnalyticsIcon, Copy, DomainIcon, EditIcon, EmojiIcon, ExternalLink, LikeIcon } from "@/components/global/icons";
import {
  Callout,
  Heading,
  PeekDivider,
  PropList,
  PropRow,
  Tag,
  Toggle,
  WeekBars,
  textActionClass,
} from "@/components/global/peek/blocks";
import { barButtonClass } from "@/components/requests/page/RequestBar";
import { CalendarPropIcon, DocPropIcon, EyePropIcon, StatusPropIcon, VotesPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import { Meter, articleUrl, helpfulColor } from "../notion/bits";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, InsightHead, InsightTable, quietToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, editArticleHref, failed, shortDay, insightQuery, useInsight } from "./data";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/** Below this share of "yes", an article needs work. */
const DOING_WELL = 70;

const ratioOf = (item: HelpReaderFeedback) => {
  const total = item.helpful + item.notHelpful;
  return total ? Math.round((item.helpful / total) * 100) : 0;
};

const fullDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/** One line on why the article is here, from the votes either side of its last edit. */
function diagnosis(item: HelpReaderFeedback, detail?: HelpFeedbackDetail) {
  const edit = detail?.edit;
  if (edit && edit.before.total >= 3 && edit.since.total >= 3) {
    const before = edit.before.helpful / edit.before.total;
    const since = edit.since.helpful / edit.since.total;
    if (before - since >= 0.25) {
      return `It stopped helping after the ${fullDay.format(new Date(item.lastEditedAt))} edit. ${edit.before.helpful} of ${edit.before.total} readers said yes before it, ${edit.since.helpful} of ${edit.since.total} since.`;
    }
  }
  const total = item.helpful + item.notHelpful;
  return `${item.notHelpful} of ${total} ${total === 1 ? "reader" : "readers"} said it didn’t help.`;
}

function Votes({ item, detail }: { item: HelpReaderFeedback; detail: HelpFeedbackDetail }) {
  const weeks = detail.weeks;
  if (!weeks || !weeks.some((week) => week.helpful + week.notHelpful > 0)) return null;
  const editDay = item.lastEditedAt.slice(0, 10);
  // The week the last edit fell in, if the chart reaches back that far.
  const edited = editDay >= weeks[0]!.start ? weeks.filter((week) => week.start <= editDay).length - 1 : -1;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className={cn("m-0 text-base font-semibold", notion.text)}>Votes by week</h3>
        <span className="ml-auto flex gap-2">
          <Tag className={notionChip.green.chip}>Yes</Tag>
          <Tag className={notionChip.red.chip}>No</Tag>
        </span>
      </div>
      <WeekBars
        bars={weeks.map((week, index) => ({
          label: shortDay(week.start),
          title: `Week of ${shortDay(week.start)}: ${week.helpful} yes, ${week.notHelpful} no`,
          marker: index === edited ? `Edited ${shortDay(item.lastEditedAt)}` : undefined,
          parts: [
            { value: week.helpful, className: "bg-[#4F8A68]" },
            { value: week.notHelpful, className: "bg-[#B4544A]" },
          ],
        }))}
      />
    </section>
  );
}

function ArticleText({ detail }: { detail: HelpFeedbackDetail }) {
  if (detail.sections.length === 0) return null;
  return (
    <section className="flex flex-col gap-1">
      <Heading>The article</Heading>
      {detail.sections.map((section, index) =>
        section.heading ? (
          <Toggle key={index} label={section.heading}>
            <p className="m-0 text-base leading-[26px] whitespace-pre-line wrap-break-word">{section.text}</p>
          </Toggle>
        ) : (
          <p key={index} className="m-0 line-clamp-6 text-base leading-[26px] whitespace-pre-line wrap-break-word">
            {section.text}
          </p>
        ),
      )}
    </section>
  );
}

const readDetail = (slug: string, articleId: string) => client.help.feedbackDetail.$get({ slug, articleId });

function FeedbackPeek({ slug, item, controls }: { slug: string; item: HelpReaderFeedback; controls: PeekControls }) {
  const { data: detail } = useInsight<HelpFeedbackDetail>(slug, `feedback-${item.id}`, () => readDetail(slug, item.id));
  const ratio = ratioOf(item);
  const needsWork = ratio < DOING_WELL;
  const publicUrl = item.status === "published" ? articleUrl(slug, item.slug) : null;
  return (
    <InsightPeek
      label="Reader feedback"
      controls={controls}
      title={item.title}
      actions={
        <>
          <Link href={editArticleHref(slug, item.id)} className={textActionClass}>
            Edit article
          </Link>
          {publicUrl ? (
            <ActionTooltip label="View on the help center">
              <a href={publicUrl} target="_blank" rel="noreferrer" aria-label="View on the help center" className={barButtonClass}>
                <DomainIcon className="size-4" />
              </a>
            </ActionTooltip>
          ) : null}
        </>
      }
      menu={[
        { label: "View analytics", icon: <AnalyticsIcon className="size-4" />, href: `/workspaces/${slug}/help/analytics` },
        publicUrl
          ? { label: "Copy link", icon: <Copy className="size-4" />, copy: publicUrl }
          : { label: "Open article", icon: <ExternalLink className="size-4" />, href: editArticleHref(slug, item.id) },
      ]}
    >
      <PropList label="Feedback properties">
        <PropRow icon={<StatusPropIcon />} label="Feedback">
          <Tag className={notionChip[needsWork ? "red" : "green"].chip}>{needsWork ? "Needs work" : "Doing well"}</Tag>
        </PropRow>
        <PropRow icon={<LikeIcon />} label="Helpful">
          <span className="tabular-nums">
            {ratio}% · {item.helpful} yes, {item.notHelpful} no
          </span>
        </PropRow>
        <PropRow icon={<EyePropIcon />} label="Views">
          <span className="tabular-nums">{item.views.toLocaleString("en-US")}</span>
        </PropRow>
        <PropRow icon={<CalendarPropIcon />} label="Last edited">
          {longDate.format(new Date(item.lastEditedAt))}
        </PropRow>
      </PropList>
      <PeekDivider />
      {needsWork ? (
        <Callout tone="red" icon={<AlertCircle />}>
          {diagnosis(item, detail)}
        </Callout>
      ) : null}
      {detail ? (
        <>
          <Votes item={item} detail={detail} />
          <ArticleText detail={detail} />
        </>
      ) : null}
    </InsightPeek>
  );
}

export default function Feedback({ workspaceSlug }: { workspaceSlug: string }) {
  const queryClient = useQueryClient();
  const prefetch = (id: string) =>
    void queryClient.prefetchQuery(
      insightQuery<HelpFeedbackDetail>(workspaceSlug, `feedback-${id}`, () => readDetail(workspaceSlug, id)),
    );
  const query = useInsight<{ items: HelpReaderFeedback[] }>(workspaceSlug, "feedback", () =>
    client.help.readerFeedback.$get({ slug: workspaceSlug }),
  );
  const items = query.data?.items ?? [];
  const action = (
    <Link href={`/workspaces/${workspaceSlug}/help/analytics`} className={quietToolClass}>
      View analytics
    </Link>
  );

  if (!query.data || items.length === 0) {
    return (
      <>
        <InsightHead title="Feedback" Icon={EmojiIcon} action={action} />
        {query.data ? (
          <Empty
            illustration="feedback"
            title="No feedback yet"
            description="When readers rate an article as helpful or not, it shows up here."
          />
        ) : (
          failed(query, "feedback")
        )}
      </>
    );
  }

  const row = (item: HelpReaderFeedback): InsightRow => {
    const ratio = ratioOf(item);
    return {
      key: item.id,
      title: item.title,
      icon: <DocPropIcon className={cn("size-3.5 shrink-0", notion.icon)} />,
      href: editArticleHref(workspaceSlug, item.id),
      action: { label: "Edit", Icon: EditIcon, href: editArticleHref(workspaceSlug, item.id) },
      cells: [
        <span key="helpful" className="flex items-center gap-2.5 tabular-nums">
          <Meter value={ratio} color={helpfulColor(ratio)} className="w-[90px]" />
          {ratio}%
        </span>,
        <span key="votes" className={cn("flex items-center gap-1.5 tabular-nums", notion.label)}>
          {item.helpful}
          <span className={notion.placeholder}>·</span>
          <span className={ratio < DOING_WELL ? "text-[#C4554D] dark:text-[#E16F64]" : undefined}>{item.notHelpful}</span>
          <span className="sr-only">yes, no</span>
        </span>,
        <span key="views" className="ml-auto tabular-nums">
          {item.views.toLocaleString("en-US")}
        </span>,
      ],
      sort: { votes: item.helpful + item.notHelpful, views: item.views },
    };
  };

  return (
    <InsightTable
      title="Feedback"
      Icon={EmojiIcon}
      action={action}
      column={{ label: "Article", Icon: DocPropIcon }}
      columns={[
        { label: "Helpful", Icon: LikeIcon, className: "flex w-[160px] shrink-0 sm:w-[190px]" },
        { label: "Yes · No", Icon: VotesPropIcon, className: "peek-fold hidden w-[140px] shrink-0 md:flex" },
        { label: "Views", Icon: EyePropIcon, className: "peek-fold hidden w-[108px] shrink-0 justify-end sm:flex" },
      ]}
      sorts={[
        { id: "default", label: "Least helpful" },
        { id: "votes", label: "Most votes" },
        { id: "views", label: "Most views" },
      ]}
      groups={[
        {
          key: "needs-work",
          label: "Needs work",
          color: "red",
          position: "that need work",
          rows: items.filter((item) => ratioOf(item) < DOING_WELL).map(row),
        },
        {
          key: "doing-well",
          label: "Doing well",
          color: "green",
          position: "doing well",
          rows: items.filter((item) => ratioOf(item) >= DOING_WELL).map(row),
        },
      ]}
      footer={<FooterCount label="Count" value={items.length} />}
      prefetch={prefetch}
      renderPeek={(key, controls) => {
        const item = items.find((candidate) => candidate.id === key);
        return item ? <FeedbackPeek slug={workspaceSlug} item={item} controls={controls} /> : null;
      }}
    />
  );
}
