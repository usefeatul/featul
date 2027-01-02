"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { Bell, CheckIcon, Copy, ShareIcon } from "@/components/global/icons";
import RoleBadge from "@/components/global/RoleBadge";
import StatusIcon from "@/components/requests/StatusIcon";
import { ChangelogRenderer } from "@/components/changelog/ChangelogRenderer";
import { PeekDivider, peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { BarTip, barButtonClass, type BarStep } from "@/components/requests/page/RequestBar";
import { CalendarPropIcon, DotsIcon, DownIcon, FlagPropIcon, LinkPropIcon, PersonPropIcon, SidePeekIcon, TagsPropIcon, UpIcon } from "@/components/requests/page/icons";
import { longDate, notion, notionChip, peekedRowClass, rowButtonClass, tagColor } from "@/components/requests/page/notion";
import { canPeek } from "@/hooks/useRequestPeek";
import { changelogEntryHref, shippedSummary, type PortalChangelogAuthor, type PortalChangelogEntry } from "@/lib/changelog/portal";
import { getInitials } from "@/utils/user";
import { Step, barTextClass } from "../portal/PageBar";
import { copyPostLink, sharePostLink } from "../request/actions/RequestShareAction";
import { PeekTip } from "@/components/requests/page/PeekTip";
import { PortalFlagChips } from "../portal/flags";
import { usePortalData } from "../PortalDataProvider";
import { useChangelogSubscription } from "./ChangelogSubscribeBar";

function Row({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[34px] items-center">
      <dt className={cn("flex w-32 shrink-0 items-center gap-2 text-sm leading-[18px] sm:w-40", notion.label)}>
        <span aria-hidden className={cn("flex [&_svg]:size-4", notion.icon)}>
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </dt>
      <dd className={cn("m-0 flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 py-1 text-sm leading-[18px]", notion.text)}>
        {children}
      </dd>
    </div>
  );
}

/** A tag as a Notion select chip, in the colour it has everywhere. */
export function EntryTag({ tag }: { tag: { name: string; slug?: string } }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] max-w-48 items-center rounded-[4px] px-[7px] text-[13px] leading-4",
        notionChip[tagColor(tag.slug || tag.name)].chip,
      )}
    >
      <span className="truncate">{tag.name}</span>
    </span>
  );
}

export function EntryAuthor({ author, size = "sm" }: { author?: PortalChangelogAuthor; size?: "sm" | "md" }) {
  const name = author?.name || "Team";
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar className={cn("relative shrink-0 overflow-visible", size === "md" ? "size-[22px]" : "size-5")}>
        {author?.image ? <AvatarImage src={author.image} alt="" /> : null}
        <AvatarFallback className="bg-muted text-[9px] text-muted-foreground">{getInitials(name)}</AvatarFallback>
        <RoleBadge role={author?.role} isOwner={author?.isOwner} className="bg-background" />
      </Avatar>
      <span className="truncate">{name}</span>
    </span>
  );
}

const CompletedIcon = () => <StatusIcon status="completed" className="size-4" />;

/** A plain click, not one that asks for a new tab or window. */
function isPlainClick(event: React.MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/** The blue check on the shipped ideas' folder tab. */
function ShippedTabIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0">
      <circle cx="8" cy="8" r="7" className="fill-[#337EA9] dark:fill-[#5FA4CF]" />
      <path d="M4.8 8.2l2.1 2.1 4.3-4.6" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "5 ideas from your board made it into this update, with 226 votes between them." */
function shippedLine(posts: PortalChangelogEntry["relatedPosts"]) {
  const count = posts.length;
  const votes = posts.reduce((sum, post) => sum + (post.upvotes ?? 0), 0);
  const ideas = count === 1 ? "1 idea from your board made" : `${count} ideas from your board made`;
  if (votes === 0) return `${ideas} it into this update.`;
  const voteWords = `${votes.toLocaleString("en-US")} ${votes === 1 ? "vote" : "votes"}`;
  return count === 1 ? `${ideas} it into this update, with ${voteWords}.` : `${ideas} it into this update, with ${voteWords} between them.`;
}

/**
 * The ideas an update shipped, as a blue card under a "Shipped from your ideas" folder tab (Paper
 * "Portal · Changelog entry page · round 2", option A). Given onOpenIdea, a click opens the idea
 * in the side peek where there is room (with Open on hover, as on the feedback list); otherwise
 * each goes to its page.
 */
function ShippedIdeas({
  entry,
  peekedIdea,
  onOpenIdea,
}: {
  entry: PortalChangelogEntry;
  peekedIdea?: string | null;
  onOpenIdea?: (slug: string) => void;
}) {
  if (entry.relatedPosts.length === 0) return null;
  const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";
  const blue = "text-[#2B6A8E] dark:text-[#9CC9E6]";
  return (
    <section aria-labelledby={`shipped-${entry.id}`} className="mt-4 flex flex-col">
      <h2
        id={`shipped-${entry.id}`}
        className={cn("m-0 inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]", tint, blue)}
      >
        <ShippedTabIcon />
        Shipped from your ideas
      </h2>
      <div className={cn("flex flex-col rounded-b-[10px] rounded-tr-[10px] px-2.5 pb-2.5 pt-3", tint)}>
        <p className={cn("m-0 px-2 pb-2.5 text-sm leading-5", blue)}>{shippedLine(entry.relatedPosts)}</p>
        <ul className="m-0 flex list-none flex-col rounded-lg bg-background p-1">
          {entry.relatedPosts.map((post) => {
            const open = (event: React.MouseEvent) => {
              if (!onOpenIdea || !isPlainClick(event) || !canPeek()) return;
              event.preventDefault();
              onOpenIdea(post.slug);
            };
            return (
              <li
                key={post.id}
                className={cn(
                  "group relative flex h-9 min-w-0 items-center gap-2.5 rounded-[6px] px-2.5 text-sm font-medium leading-[18px] transition-colors",
                  notion.text,
                  notion.hover,
                  peekedIdea === post.slug && peekedRowClass,
                )}
              >
                <Link
                  href={`/board/p/${encodeURIComponent(post.slug)}`}
                  onClick={open}
                  aria-label={post.title}
                  className="absolute inset-0 rounded-[6px] focus-visible:outline-2 focus-visible:outline-ring"
                />
                <StatusIcon status={post.roadmapStatus ?? "completed"} className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{post.title}</span>
                {onOpenIdea ? (
                  <PeekTip>
                    <button
                      type="button"
                      aria-label={`Open ${post.title} in side peek`}
                      onClick={() => onOpenIdea(post.slug)}
                      className={cn(rowButtonClass, "ml-0 max-lg:hidden! group-hover:flex", notion.label)}
                    >
                      <SidePeekIcon className="size-[11px]" />
                      Open
                    </button>
                  </PeekTip>
                ) : null}
                {typeof post.upvotes === "number" ? (
                  <span className={cn("shrink-0 text-[13px] font-normal tabular-nums", notion.label)}>
                    {post.upvotes.toLocaleString("en-US")} {post.upvotes === 1 ? "vote" : "votes"}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The last thing on an update: a grey callout to get the next one by email. */
function SubscribeCallout() {
  const { subdomain } = usePortalData();
  const { subscribed, pending, toggle, authModal } = useChangelogSubscription(subdomain);
  return (
    <section
      aria-label="Get updates by email"
      className="mt-2 flex flex-col gap-3 rounded-[10px] bg-[#37352F]/[0.035] px-[18px] py-4 sm:flex-row sm:items-center sm:gap-3.5 dark:bg-white/[0.04]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <Bell aria-hidden className={cn("size-[18px] shrink-0", notion.icon)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className={cn("m-0 text-sm font-semibold leading-5", notion.text)}>
            {subscribed ? "You'll get the next update by email" : "Get the next update by email"}
          </p>
          <p className={cn("m-0 text-[13px] leading-[18px]", notion.label)}>One short email when something ships. No spam.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={subscribed}
        className={cn(
          "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 max-sm:w-full rounded-lg px-3.5 text-sm font-medium leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60 [&_svg]:size-3.5",
          subscribed
            ? cn("bg-black/[0.05] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.1]", notion.text)
            : "bg-[#37352F] text-white hover:bg-[#2F2E2A] dark:bg-[#E6E6E5] dark:text-[#191919] dark:hover:bg-white",
        )}
      >
        {subscribed ? <CheckIcon /> : null}
        {subscribed ? "Subscribed" : "Subscribe"}
      </button>
      {authModal}
    </section>
  );
}

/**
 * The bar above an update, in the side peek and on its own page alike: the way out (`leading`),
 * stepping through the list, then share, copy link and more.
 */
export function EntryBar({
  leading,
  prev,
  next,
  position,
  entry,
  slug,
  className,
  shareClassName,
}: {
  leading: React.ReactNode;
  prev?: BarStep;
  next?: BarStep;
  /** "3 of 21" */
  position?: string;
  entry?: Pick<PortalChangelogEntry, "title">;
  slug: string;
  className?: string;
  /** Extra classes for Share, such as the strip's soft button. */
  shareClassName?: string;
}) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}${changelogEntryHref(slug)}` : "";
  const stepping = Boolean(prev || next);
  const run = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-0.5 bg-background px-3 sm:px-4", notion.font, className)}>
      {leading}
      {stepping ? (
        <>
          <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
          <Step step={prev} label="Newer update" shortcut="Z">
            <UpIcon />
          </Step>
          <Step step={next} label="Older update" shortcut="X">
            <DownIcon />
          </Step>
        </>
      ) : null}
      {position ? (
        <span className={cn("hidden truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>{position}</span>
      ) : null}
      <div className="flex-1" />
      {entry ? (
        <>
          <button type="button" onClick={() => void sharePostLink(url, entry.title)} className={cn(barTextClass, shareClassName)}>
            Share
          </button>
          <BarTip label="Copy link">
            <button type="button" aria-label="Copy link" onClick={() => void copyPostLink(url)} className={barButtonClass}>
              <LinkPropIcon />
            </button>
          </BarTip>
          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <BarTip label="More">
              <PopoverTrigger asChild>
                <button type="button" aria-label="More" className={barButtonClass}>
                  <DotsIcon />
                </button>
              </PopoverTrigger>
            </BarTip>
            <PopoverContent align="end" list className="w-fit min-w-0">
              <PopoverList>
                <PopoverListItem onClick={run(() => void copyPostLink(url))}>
                  <Copy className="size-4" />
                  <span className="text-sm">Copy link</span>
                </PopoverListItem>
                <PopoverListItem onClick={run(() => void sharePostLink(url, entry.title))}>
                  <ShareIcon className="size-4" />
                  <span className="text-sm">Share</span>
                </PopoverListItem>
              </PopoverList>
            </PopoverContent>
          </Popover>
        </>
      ) : null}
    </div>
  );
}

/**
 * A changelog update laid out as a Notion page: title, properties (type, published, authors,
 * ideas shipped), then the cover, the text, the ideas it shipped and a way to get the next one.
 */
export function ChangelogEntryPage({
  entry,
  bar,
  contained = false,
  peekedIdea,
  onOpenIdea,
}: {
  entry: PortalChangelogEntry;
  bar: React.ReactNode;
  /** In the side peek the page scrolls inside the panel; on its own page the window scrolls. */
  contained?: boolean;
  /** The shipped idea open in the side peek beside the page. */
  peekedIdea?: string | null;
  /** Opens a shipped idea in the side peek; without it each idea links to its page. */
  onOpenIdea?: (slug: string) => void;
}) {
  const shipped = shippedSummary(entry.relatedPosts);

  const article = (
    <article className={cn(peekColumn, "flex min-w-0 flex-col pt-3 pb-20", notion.font)}>
      <div className="pb-2.5 pt-3.5">
        <h1 className={cn(peekTitleClass, notion.text)}>{entry.title}</h1>
      </div>

      <dl aria-label="Properties" className="m-0 flex flex-col pb-3">
        {entry.tags.length > 0 ? (
          <Row icon={<TagsPropIcon />} label="Type">
            <span className="flex flex-wrap items-center gap-1.5">
              {entry.tags.map((tag) => (
                <EntryTag key={tag.id} tag={tag} />
              ))}
            </span>
          </Row>
        ) : null}
        {entry.isPinned || entry.isFeatured ? (
          <Row icon={<FlagPropIcon />} label="Flags">
            <PortalFlagChips flags={entry} size="page" />
          </Row>
        ) : null}
        {entry.publishedAt ? (
          <Row icon={<CalendarPropIcon />} label="Published">
            <time dateTime={entry.publishedAt}>{longDate.format(new Date(entry.publishedAt))}</time>
          </Row>
        ) : null}
        <Row icon={<PersonPropIcon />} label={entry.authors.length > 1 ? "Authors" : "Author"}>
          {(entry.authors.length > 0 ? entry.authors : [entry.author]).map((author, index) => (
            <EntryAuthor key={`${author?.name ?? "author"}-${index}`} author={author} />
          ))}
        </Row>
        {shipped ? (
          <Row icon={<CompletedIcon />} label="Ideas shipped">
            <span>{shipped.votes ? `${shipped.ideas} · ${shipped.votes}` : shipped.ideas}</span>
          </Row>
        ) : null}
      </dl>

      <PeekDivider />

      <div className={cn("flex flex-col gap-4 pt-5", notion.text)}>
        {entry.coverImage ? (
          <div className="overflow-hidden rounded-lg bg-[#F1F1EF] dark:bg-white/[0.04]">
            <img src={entry.coverImage} alt="" className="aspect-[2/1] w-full object-cover" />
          </div>
        ) : null}
        {entry.content ? (
          <ChangelogRenderer content={entry.content} className="text-base leading-[26px]" />
        ) : entry.summary ? (
          <p className="m-0 text-base leading-[26px]">{entry.summary}</p>
        ) : null}
        <ShippedIdeas entry={entry} peekedIdea={peekedIdea} onOpenIdea={onOpenIdea} />
        <SubscribeCallout />
      </div>
    </article>
  );

  if (!contained) {
    return (
      <div className={cn("flex min-w-0 flex-col", notion.font)}>
        {bar}
        {article}
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", notion.font)}>
      {bar}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain">{article}</div>
    </div>
  );
}
