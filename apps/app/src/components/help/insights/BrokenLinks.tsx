"use client";

import React, { useState } from "react";
import Link from "next/link";
import { client } from "@featul/api/client";
import type { BrokenLink, BrokenLinkReport } from "@featul/api/help/links";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, BrokenLinkIcon, Copy, ExternalLink, FixIcon } from "@/components/global/icons";
import {
  Callout,
  Heading,
  InlineTable,
  PeekDivider,
  PropList,
  PropRow,
  Quote,
  Tag,
  textActionClass,
} from "@/components/global/peek/blocks";
import { CalendarPropIcon, DocPropIcon, LinkPropIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { workspaceHost } from "@/config/domain";
import { relativeTime } from "@/lib/time";
import { InsightPeek } from "./InsightPeek";
import { FooterCount, InsightHead, InsightTable, primaryToolClass, type InsightRow, type PeekControls } from "./InsightTable";
import { Empty, editArticleHref, failed, useInsight } from "./data";

const keyOf = (link: BrokenLink) => `${link.articleId}:${link.href}`;

const label = (link: BrokenLink) => link.href || "(empty link)";

/** A page that exists but isn't readable is a milder problem than one that's gone. */
const tone = (reason: string) => (/published|collection/i.test(reason) ? "yellow" : "red");

/** The full address a reader is sent to. */
function target(slug: string, href: string) {
  if (!href) return null;
  if (href.startsWith("//")) return `https:${href}`;
  if (href.startsWith("/")) return `https://${workspaceHost(slug)}${href}`;
  return /^https?:\/\//i.test(href) ? href : null;
}

function explain(reason: string) {
  if (reason === "Article isn't published") return "Readers who click this link can’t open the article until it’s published.";
  if (/doesn't exist|not found|missing or/i.test(reason)) return "Readers who click this link land on a page that doesn’t exist.";
  if (/missing https/i.test(reason)) return "This address has no https:// or leading /, so the link goes to the wrong place.";
  return `Readers who click this link may not reach the page. ${reason}.`;
}

function LinkPeek({
  slug,
  link,
  links,
  checkedAt,
  controls,
}: {
  slug: string;
  link: BrokenLink;
  /** Every broken link in the same article. */
  links: BrokenLink[];
  checkedAt: number;
  controls: PeekControls;
}) {
  const address = target(slug, link.href);
  const edit = editArticleHref(slug, link.articleId);
  return (
    <InsightPeek
      label="Broken link"
      controls={controls}
      title={label(link)}
      actions={
        <Link href={edit} className={textActionClass}>
          Edit article
        </Link>
      }
      menu={[
        { label: "Open article", icon: <ExternalLink className="size-4" />, href: edit },
        { label: "Copy link", icon: <Copy className="size-4" />, copy: address ?? link.href },
      ]}
    >
      <PropList label="Link properties">
        <PropRow icon={<AlertCircle />} label="Problem">
          <Tag className={notionChip[tone(link.reason)].chip}>{link.reason}</Tag>
        </PropRow>
        <PropRow icon={<DocPropIcon />} label="Article">
          <Link href={edit} className={cn("truncate", notion.link)}>
            {link.articleTitle}
          </Link>
        </PropRow>
        <PropRow icon={<LinkPropIcon />} label="Points to">
          {address ? (
            <a href={address} target="_blank" rel="noreferrer" className={cn("truncate", notion.link)}>
              {address.replace(/^https?:\/\//, "")}
            </a>
          ) : (
            <span className={notion.placeholder}>{link.href || "Nothing"}</span>
          )}
        </PropRow>
        <PropRow icon={<CalendarPropIcon />} label="Checked">
          {relativeTime(new Date(checkedAt).toISOString())}
        </PropRow>
      </PropList>
      <PeekDivider />
      <Callout tone={tone(link.reason)} icon={<AlertCircle />}>
        {explain(link.reason)}
      </Callout>

      {link.context ? (
        <section className="flex flex-col gap-2">
          <Heading>Where it is</Heading>
          <Quote>
            {link.context.before}
            <span className="rounded-[4px] bg-[#FFE2DD] px-1 underline underline-offset-[3px] dark:bg-[#522E2A]">
              {link.context.text}
            </span>
            {link.context.after}
          </Quote>
        </section>
      ) : null}

      {links.length > 1 ? (
        <section className="flex flex-col gap-1.5">
          <h3 className={cn("m-0 text-base font-semibold", notion.text)}>Broken in this article</h3>
          <InlineTable
            columns={[{ label: "Link" }, { label: "Problem", width: 230 }]}
            rows={links.map((other) => ({
              key: other.href,
              current: other.href === link.href,
              cells: [
                <span key="link" className="truncate">{label(other)}</span>,
                <Tag key="problem" className={notionChip[tone(other.reason)].chip}>{other.reason}</Tag>,
              ],
            }))}
          />
        </section>
      ) : null}
    </InsightPeek>
  );
}

export default function BrokenLinks({ workspaceSlug }: { workspaceSlug: string }) {
  const query = useInsight<BrokenLinkReport>(workspaceSlug, "links", () =>
    client.help.brokenLinks.$get({ slug: workspaceSlug }),
  );
  // Only a check the reader asked for says so; the one after arriving runs quietly.
  const [asked, setAsked] = useState(false);
  const action = (
    <button
      type="button"
      disabled={asked}
      onClick={() => {
        setAsked(true);
        void query.refetch().finally(() => setAsked(false));
      }}
      className={primaryToolClass}
    >
      {asked ? "Checking…" : "Check again"}
    </button>
  );
  const { links = [], checked = 0, skipped = 0 } = query.data ?? {};

  // With other sites still to be asked, the table stands and fills in.
  if (!query.data || (links.length === 0 && !query.data.partial)) {
    return (
      <>
        <InsightHead title="Broken links" Icon={BrokenLinkIcon} action={action} />
        {query.data ? (
          <Empty
            illustration="brokenLink"
            title="No broken links"
            description={
              checked === 0
                ? "Links you add to your articles are checked here."
                : skipped > 0
                  ? `Checked ${checked} ${checked === 1 ? "link" : "links"}, ${skipped} more not checked.`
                  : `All ${checked} ${checked === 1 ? "link" : "links"} in your articles work.`
            }
          />
        ) : (
          failed(query, "brokenLink")
        )}
      </>
    );
  }

  const row = (link: BrokenLink): InsightRow => ({
    key: keyOf(link),
    title: label(link),
    icon: <LinkPropIcon className={cn("size-3.5 shrink-0", notion.icon)} />,
    href: editArticleHref(workspaceSlug, link.articleId),
    action: { label: "Fix", Icon: FixIcon, href: editArticleHref(workspaceSlug, link.articleId) },
    cells: [
      <Tag key="problem" className={notionChip[tone(link.reason)].chip}>
        {link.reason}
      </Tag>,
    ],
    sort: {},
  });
  const articles = new Map(links.map((link) => [link.articleId, link.articleTitle]));

  return (
    <InsightTable
      title="Broken links"
      Icon={BrokenLinkIcon}
      action={action}
      column={{ label: "Link", Icon: LinkPropIcon }}
      columns={[{ label: "Problem", Icon: AlertCircle, className: "flex w-1/2 max-w-[300px] shrink-0 sm:w-2/5" }]}
      sorts={[{ id: "default", label: "By article" }]}
      groups={[...articles].map(([articleId, title]) => ({
        key: articleId,
        label: title || "Untitled",
        color: "gray",
        icon: <DocPropIcon className="size-3 shrink-0 text-[#5B97BD]" />,
        position: "in this article",
        rows: links.filter((link) => link.articleId === articleId).map(row),
      }))}
      footer={
        <>
          <FooterCount label="Broken" value={links.length} />
          <FooterCount label="Checked" value={checked} />
          {skipped > 0 ? <FooterCount label="Not checked" value={skipped} /> : null}
        </>
      }
      renderPeek={(key, controls) => {
        const link = links.find((candidate) => keyOf(candidate) === key);
        return link ? (
          <LinkPeek
            slug={workspaceSlug}
            link={link}
            links={links.filter((candidate) => candidate.articleId === link.articleId)}
            checkedAt={query.data?.partial ? Date.now() : query.dataUpdatedAt}
            controls={controls}
          />
        ) : null;
      }}
    />
  );
}
