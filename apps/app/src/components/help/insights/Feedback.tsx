"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { HelpFeedbackDetail, HelpReaderFeedback } from "@featul/api/help/insights";
import { cn } from "@featul/ui/lib/utils";
import { Copy, DomainIcon, EditIcon, ExternalLink, LikeIcon } from "@/components/global/icons";
import { Tag, Toggle, WeekBars, textActionClass } from "@/components/global/peek/blocks";
import { barButtonClass } from "@/components/requests/page/RequestBar";
import { DocPropIcon, EyePropIcon, VotesPropIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import { Meter, articleUrl, helpfulColor } from "../notion/bits";
import { Property, Section } from "../notion/analytics";
import { Moment, MomentDetail, NextStep, StepRow, StepToggle } from "../notion/moments";
import { blueButtonClass } from "../notion/step-parts";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, InsightHead, InsightTable, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, editArticleHref, failed, shortDay, insightQuery, useInsight } from "./data";
import { ActionTooltip } from "@/components/global/ActionTooltip";

/** Below this share of "yes", an article needs work. */
const DOING_WELL = 70;

const ratioOf = (item: HelpReaderFeedback) => {
  const total = item.helpful + item.notHelpful;
  return total ? Math.round((item.helpful / total) * 100) : 0;
};

const fullDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

const share = (part: { helpful: number; total: number }) => (part.total ? part.helpful / part.total : 0);

/** The last edit, when readers liked it clearly less after it than before. */
function editDrop(detail?: HelpFeedbackDetail) {
  const edit = detail?.edit;
  if (!edit || edit.before.total < 3 || edit.since.total < 3) return null;
  return share(edit.before) - share(edit.since) >= 0.25 ? edit : null;
}

const readers = (count: number) => `${count} ${count === 1 ? "reader" : "readers"}`;

/** Votes by week inside the Rewrite row, with the last edit marked under its week. */
function Votes({ item, detail }: { item: HelpReaderFeedback; detail: HelpFeedbackDetail }) {
  const weeks = detail.weeks;
  if (!weeks || !weeks.some((week) => week.helpful + week.notHelpful > 0)) return null;
  const editDay = item.lastEditedAt.slice(0, 10);
  // The week the last edit fell in, if the chart reaches back that far.
  const edited = editDay >= weeks[0]!.start ? weeks.filter((week) => week.start <= editDay).length - 1 : -1;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 text-xs leading-4">
        <span className={notion.label}>
          <span className={cn("font-semibold", notion.text)}>Votes by week</span> · last {weeks.length} weeks
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-[2px] bg-[#4F8A68]" />
          <span className={notion.label}>Yes</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-[2px] bg-[#B4544A]" />
          <span className={notion.label}>No</span>
        </span>
      </div>
      <WeekBars
        height={72}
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
    </div>
  );
}

function ArticleText({ detail }: { detail: HelpFeedbackDetail }) {
  if (detail.sections.length === 0) return null;
  const headed = detail.sections.filter((section) => section.heading).length;
  return (
    <Section title="The article" initiallyOpen tag={headed ? <span className={cn("text-[13px] font-normal", notion.faint)}>{headed} {headed === 1 ? "section" : "sections"}</span> : undefined}>
      <div className={cn("flex flex-col gap-1", notion.text)}>
        {detail.sections.map((section, index) =>
          section.heading ? (
            <Toggle key={index} label={section.heading} className="text-sm font-medium">
              <p className="m-0 text-sm leading-6 whitespace-pre-line wrap-break-word">{section.text}</p>
            </Toggle>
          ) : (
            <p key={index} className="m-0 line-clamp-6 text-sm leading-6 whitespace-pre-line wrap-break-word">
              {section.text}
            </p>
          ),
        )}
      </div>
    </Section>
  );
}

const readDetail = (slug: string, articleId: string) => client.help.feedbackDetail.$get({ slug, articleId });

function FeedbackPeek({ slug, item, controls }: { slug: string; item: HelpReaderFeedback; controls: PeekControls }) {
  const { data: detail } = useInsight<HelpFeedbackDetail>(slug, `feedback-${item.id}`, () => readDetail(slug, item.id));
  const ratio = ratioOf(item);
  const needsWork = ratio < DOING_WELL;
  const total = item.helpful + item.notHelpful;
  const publicUrl = item.status === "published" ? articleUrl(slug, item.slug) : null;
  const edit = editArticleHref(slug, item.id);
  const since = detail?.edit?.since;
  const drop = editDrop(detail);
  const editedOn = fullDay.format(new Date(item.lastEditedAt));
  const [rewriteOpen, setRewriteOpen] = React.useState(false);
  return (
    <InsightPeek
      label="Reader feedback"
      controls={controls}
      title={item.title}
      actions={
        <>
          <Link href={edit} className={textActionClass}>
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
        publicUrl
          ? { label: "Copy link", icon: <Copy className="size-4" />, copy: publicUrl }
          : { label: "Open article", icon: <ExternalLink className="size-4" />, href: edit },
      ]}
    >
      <dl className={cn("m-0 flex flex-col", notion.font)}>
        <Property label="Feedback">
          <Tag className={notionChip[needsWork ? "red" : "green"].chip}>{needsWork ? "Needs work" : "Doing well"}</Tag>
        </Property>
        <Property label="Helpful">
          <span className="flex min-w-0 items-center gap-2 tabular-nums">
            <span className="font-semibold">{ratio}%</span>
            <span className={cn("truncate", notion.faint)}>
              {item.helpful} yes, {item.notHelpful} no
            </span>
          </span>
        </Property>
        {since && since.total > 0 ? (
          <Property label="Since the edit">
            <Tag className={notionChip[share(since) * 100 < DOING_WELL ? "red" : "green"].chip}>
              {since.helpful} of {since.total} said yes
            </Tag>
          </Property>
        ) : null}
        <Property label="Views">
          {item.views === 0 ? (
            <span className={notion.placeholder}>None</span>
          ) : (
            <span className="tabular-nums">{item.views.toLocaleString("en-US")}</span>
          )}
        </Property>
        <Property label="Last edited">{longDate.format(new Date(item.lastEditedAt))}</Property>
      </dl>

      <div className={cn("border-t", notion.divider)} />

      <div className={notion.font}>
        <ol className="m-0 flex list-none flex-col p-0">
          {drop ? (
            <Moment glyph="fall" tone="red" title={`Stopped helping after the ${editedOn} edit`}>
              <MomentDetail>
                {drop.before.helpful} of {drop.before.total} readers said yes before it, {drop.since.helpful} of {drop.since.total} since.
              </MomentDetail>
            </Moment>
          ) : needsWork ? (
            <Moment glyph="alert" tone="red" title={`${item.notHelpful} of ${readers(total)} said it didn’t help`}>
              <MomentDetail>Fewer than {DOING_WELL / 10} in 10 found what they came for.</MomentDetail>
            </Moment>
          ) : (
            <Moment glyph="rise" tone="green" title={`${item.helpful} of ${readers(total)} said it helped`}>
              <MomentDetail>It’s doing well, so keep what works.</MomentDetail>
            </Moment>
          )}
          {!drop && since && since.total > 0 ? (
            <Moment glyph="pencil" tone="gray" title={`Edited ${editedOn}`}>
              <MomentDetail>
                {since.helpful} of {readers(since.total)} said yes since.
              </MomentDetail>
            </Moment>
          ) : null}
          {item.views > 0 && total > 0 ? (
            <Moment glyph="eye" tone="gray" title={`Read ${item.views.toLocaleString("en-US")} ${item.views === 1 ? "time" : "times"}`}>
              <MomentDetail>
                {readers(total)} voted
                {item.views >= total * 2 ? `, about 1 in ${Math.round(item.views / total)}` : ""}.
              </MomentDetail>
            </Moment>
          ) : null}
        </ol>

        <NextStep>
          <StepToggle
            glyph="pencil"
            tone="purple"
            title={needsWork ? "Rewrite it" : "Edit it"}
            reason={
              drop
                ? "So readers find what they came for again"
                : needsWork
                  ? "So readers find what they came for"
                  : "It’s helping, so change only what’s out of date"
            }
            open={rewriteOpen}
            onOpenChange={setRewriteOpen}
          >
            {detail ? <Votes item={item} detail={detail} /> : null}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href={edit} className={blueButtonClass}>
                Open the editor
              </Link>
            </div>
            <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>
              Its history keeps every earlier version, so you can compare or bring one back.
            </p>
          </StepToggle>
          {publicUrl ? (
            <StepRow
              glyph="globe"
              tone="blue"
              title="View on the help center"
              reason={publicUrl.replace(/^https?:\/\//, "")}
              href={publicUrl}
              external
            />
          ) : null}
        </NextStep>

        {detail ? <ArticleText detail={detail} /> : null}
      </div>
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
  if (!query.data || items.length === 0) {
    return (
      <>
        <InsightHead title="Feedback" />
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
        <span key="views" className={cn("ml-auto tabular-nums", item.views === 0 && notion.placeholder)}>
          {item.views === 0 ? "None" : item.views.toLocaleString("en-US")}
        </span>,
      ],
      sort: { votes: item.helpful + item.notHelpful, views: item.views },
    };
  };

  return (
    <InsightTable
      title="Feedback"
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
