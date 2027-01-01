"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { BrokenLink, BrokenLinkReport } from "@featul/api/help/links";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { AlertCircle, Copy, ExternalLink, FixIcon } from "@/components/global/icons";
import { Tag, textActionClass } from "@/components/global/peek/blocks";
import { DocPropIcon, LinkPropIcon } from "@/components/requests/page/icons";
import { notion, notionChip } from "@/components/requests/page/notion";
import { workspaceHost } from "@/config/domain";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import { useRequestPeek } from "@/hooks/useRequestPeek";
import { expectOk, useHelpTree } from "@/hooks/useHelpTree";
import { Property, Section } from "../notion/analytics";
import { Moment, MomentDetail, NextStep, StepRow, StepToggle } from "../notion/moments";
import { DetailProperty, blueButtonClass, outlineButtonClass } from "../notion/step-parts";
import { ArticlePicker, useClosestArticles, type Pointable } from "./gap-actions";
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

/** What a reader runs into, and a line on why. */
function problem(reason: string, external: boolean) {
  if (reason === "Article isn't published") {
    return { title: "Readers can’t open the article yet", detail: "It points to a draft, which opens only once it’s published." };
  }
  if (reason === "Article doesn't exist") {
    return { title: "Readers land on a page that doesn’t exist", detail: "No article uses this address, so the link opens the help center’s not found page." };
  }
  if (reason === "Page doesn't exist") {
    return { title: "Readers land on a page that doesn’t exist", detail: "Nothing in the help center lives at this address." };
  }
  if (/collection/i.test(reason)) {
    return { title: "Readers land on an empty collection", detail: "The collection is gone, or has no published articles yet." };
  }
  if (reason === "Page not found") {
    return { title: "Readers land on a page that doesn’t exist", detail: "The other site answered that the page isn’t there." };
  }
  if (/missing https/i.test(reason)) {
    return { title: "The address is incomplete", detail: "It has no https:// or leading /, so the link goes to the wrong place." };
  }
  if (reason === "Link has no address") {
    return { title: "The link goes nowhere", detail: "The words are linked, but the address is empty." };
  }
  return {
    title: external ? "Readers may not reach the other site" : "Readers may not reach the page",
    detail: `${reason.replace(/\.$/, "")}.`,
  };
}

/** The words in a help center address, to find the article it meant: "/help/articles/set-up-webhooks" → "set up webhooks". */
function addressWords(href: string) {
  const path = href.split(/[?#]/)[0] ?? "";
  const last = path.split("/").filter(Boolean).pop() ?? "";
  return last.replace(/[-_.]+/g, " ").trim();
}

const linksKey = (slug: string) => ["help-insights", slug, "links"];

/** Sends the link to another article at once, with Undo; the peek moves on to the next one. */
function useRepoint(slug: string, link: BrokenLink, controls: PeekControls) {
  const queryClient = useQueryClient();
  const send = async (from: string, to: string) => {
    const res = await client.help.brokenLinkRepoint.$post({ slug, articleId: link.articleId, from, to });
    await expectOk(res, "Couldn't change the link");
    await queryClient.invalidateQueries({ queryKey: ["help-article", slug, link.articleId] });
  };
  const put = (change: (links: BrokenLink[]) => BrokenLink[]) =>
    queryClient.setQueryData<BrokenLinkReport>(linksKey(slug), (data) => (data ? { ...data, links: change(data.links) } : data));
  const without = (links: BrokenLink[]) => links.filter((other) => keyOf(other) !== keyOf(link));

  return async (article: Pointable) => {
    const to = `/help/articles/${article.slug}`;
    (controls.onNext ?? controls.onClose)();
    put(without);
    try {
      await send(link.href, to);
      toast("Link fixed", {
        action: {
          label: "Undo",
          onClick: () => {
            put((links) => [...without(links), link]);
            send(to, link.href).catch((error) => {
              put(without);
              toast.error(error instanceof Error ? error.message : "Couldn't change the link");
            });
          },
        },
      });
    } catch (error) {
      put((links) => [...without(links), link]);
      toast.error(error instanceof Error ? error.message : "Couldn't change the link");
    }
  };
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
  const timeLabel = useTimeLabel();
  const { openPeek } = useRequestPeek();
  const tree = useHelpTree(slug);
  const address = target(slug, link.href);
  const edit = editArticleHref(slug, link.articleId);
  const external = Boolean(address && !address.startsWith(`https://${workspaceHost(slug)}/`));
  const what = problem(link.reason, external);
  const color = tone(link.reason);

  // The linked words say what the writer meant; the address is the fallback.
  const query = link.context?.text.trim() || addressWords(link.href);
  const { articles, loading } = useClosestArticles(slug, query);
  const best = articles.find(({ article, shared }) => shared > 0 && article.id !== link.articleId)?.article ?? null;
  const repoint = useRepoint(slug, link, controls);
  const [fixOpen, setFixOpen] = React.useState(false);
  const [picking, setPicking] = React.useState(false);

  // A link to a draft can also be fixed by publishing that draft.
  const pathSlug = link.href.split(/[?#]/)[0]?.split("/").filter(Boolean).pop();
  const draft =
    link.reason === "Article isn't published" && pathSlug
      ? tree.data?.articles.find((article) => article.slug === pathSlug)
      : undefined;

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
      <dl className={cn("m-0 flex flex-col", notion.font)}>
        <Property label="Problem">
          <Tag className={notionChip[color].chip}>{link.reason}</Tag>
        </Property>
        <Property label="Article">
          <Link href={edit} className={cn("truncate", notion.link)}>
            {link.articleTitle || "Untitled"}
          </Link>
        </Property>
        <Property label="Points to">
          {address ? (
            <a href={address} target="_blank" rel="noreferrer" className={cn("truncate", notion.link)}>
              {address.replace(/^https?:\/\//, "")}
            </a>
          ) : (
            <span className={cn("truncate", notion.placeholder)}>{link.href || "Nothing"}</span>
          )}
        </Property>
        <Property label="Checked">{timeLabel(new Date(checkedAt).toISOString())}</Property>
      </dl>

      <div className={cn("border-t", notion.divider)} />

      <div className={notion.font}>
        <ol className="m-0 flex list-none flex-col p-0">
          <Moment glyph="alert" tone={color} title={what.title}>
            <MomentDetail>{what.detail}</MomentDetail>
            {link.context ? (
              <blockquote className={cn("m-0 mt-2 border-l-[3px] border-current py-0.5 pl-3.5 text-sm leading-6", notion.text)}>
                <span className={notion.label}>{link.context.before}</span>
                <span className="text-[#D44C47] underline underline-offset-[3px] dark:text-[#F5C7BF]">{link.context.text}</span>
                <span className={notion.label}>{link.context.after}</span>
              </blockquote>
            ) : null}
          </Moment>
        </ol>

        <NextStep>
          <StepToggle
            glyph="pencil"
            tone="purple"
            title="Fix the link"
            reason="So readers reach a page when they click it"
            open={fixOpen}
            onOpenChange={setFixOpen}
          >
            <div className="flex flex-col">
              <DetailProperty icon="text" label="Link text">
                {link.context?.text ? (
                  <span className={cn("truncate", notion.text)}>{link.context.text}</span>
                ) : (
                  <span className={notion.placeholder}>–</span>
                )}
              </DetailProperty>
              <DetailProperty icon="link" label="Goes to">
                <span className="truncate text-[#D44C47] line-through dark:text-[#E16F64]">{link.href || "Nothing"}</span>
              </DetailProperty>
              <DetailProperty icon="page" label="Close match">
                {best ? (
                  <>
                    <span className={cn("min-w-0 truncate", notion.text)}>{best.title}</span>
                    <span className={cn("min-w-0 truncate", notion.faint)}>/{best.slug}</span>
                  </>
                ) : (
                  <span className={notion.placeholder}>{loading ? "Looking…" : "None found"}</span>
                )}
              </DetailProperty>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {best ? (
                <button type="button" onClick={() => void repoint(best)} className={cn(blueButtonClass, "max-w-full")}>
                  <span className="truncate">Point it to {best.title}</span>
                </button>
              ) : null}
              <Popover open={picking} onOpenChange={setPicking}>
                <PopoverTrigger asChild>
                  <button type="button" className={best ? outlineButtonClass : blueButtonClass}>
                    {best ? "Pick another article" : "Pick an article"}
                  </button>
                </PopoverTrigger>
                <PopoverContent list align="start" sideOffset={6} className="w-fit min-w-0">
                  <ArticlePicker
                    slug={slug}
                    query={query || link.articleTitle}
                    exclude={[link.articleId]}
                    note="The link goes to the article you pick. The words readers see stay the same."
                    onPick={(article) => {
                      setPicking(false);
                      void repoint(article);
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <p className={cn("m-0 -mt-1 text-xs leading-4", notion.faint)}>Only the address changes. The words readers see stay the same.</p>
          </StepToggle>
          {draft ? (
            <StepRow
              glyph="doc"
              tone="yellow"
              title="Open the draft it points to"
              reason={draft.title}
              href={editArticleHref(slug, draft.id)}
            />
          ) : null}
          <StepRow glyph="doc" tone="gray" title="Open the article" reason={link.articleTitle || "Untitled"} href={edit} />
        </NextStep>

        {links.length > 1 ? (
          <Section title="Broken in this article" count={links.length} initiallyOpen>
            <ul className="m-0 flex list-none flex-col p-0">
              {links.map((other) => {
                const current = keyOf(other) === keyOf(link);
                return (
                  <li key={other.href}>
                    <button
                      type="button"
                      aria-current={current || undefined}
                      onClick={() => (current ? undefined : openPeek(keyOf(other)))}
                      className={cn(
                        "-mx-1.5 flex h-[34px] w-[calc(100%+12px)] cursor-pointer items-center gap-2.5 rounded-[4px] px-1.5 text-left text-sm",
                        current ? "bg-[#37352F]/[0.05] dark:bg-white/[0.055]" : notion.hover,
                      )}
                    >
                      <LinkPropIcon className={cn("size-3.5 shrink-0", notion.icon)} />
                      <span className={cn("min-w-0 flex-1 truncate", notion.text)}>{label(other)}</span>
                      <Tag className={notionChip[tone(other.reason)].chip}>{other.reason}</Tag>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>
        ) : null}
      </div>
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
        <InsightHead title="Broken links" action={action} />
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
