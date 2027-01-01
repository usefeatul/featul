"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import TextareaAutosize from "react-textarea-autosize";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import {
  ArticleIcon,
  DislikeIcon,
  DocsIcon,
  DomainIcon,
  LanguagesIcon,
  LikeIcon,
  NoCollectionIcon,
  Plus,
} from "@/components/global/icons";
import { EditableTitle } from "@/components/requests/page/editable";
import {
  CalendarPropIcon,
  DocPropIcon,
  EyePropIcon,
  PersonPropIcon,
  StatusPropIcon,
} from "@/components/requests/page/icons";
import { longDate, notion, notionChip } from "@/components/requests/page/notion";
import { Tag, peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { HelpCollectionIcon } from "../icons";
import { helpfulRatio, type HelpAdminArticle, type HelpAdminCollection } from "../types";
import { ArticleStatusChip, Meter, ShortDay, articleUrl } from "./bits";
import Pricing from "@/components/sidebar/pricing";
import { FullLockTag, HelpfulProperty, PublishFullHover, ViewsProperty, publishFull } from "./trends";
import { ARTICLE_STATUS_LABELS, type ArticleStatus } from "./view";

export type ArticleDocumentProps = {
  workspaceSlug: string;
  title: string;
  summary: string;
  status: ArticleStatus;
  collectionId: string | null;
  collections: HelpAdminCollection[];
  /** Unset until a new article is first saved. */
  slug?: string;
  /** Unset until a new article is first saved; the Views and Helpful trends need it. */
  articleId?: string;
  createdAt?: string | Date;
  /** The "Authors" property. */
  authors: ReactNode;
  /** The "Languages" property; unset until the article is saved. */
  languages?: ReactNode;
  /** The "Address" property, editable; without it the address is only shown. */
  address?: ReactNode;
  stats: Pick<HelpAdminArticle, "viewCount" | "helpfulCount" | "notHelpfulCount">;
  /** Without these the article is only shown, as while it loads. */
  onTitleChange?: (title: string) => void;
  onTitleDone?: () => void;
  onTitleEnter?: () => void;
  onSummaryChange?: (summary: string) => void;
  onStatusChange?: (status: ArticleStatus) => void;
  /** On the free plan, how many articles are live: a draft can't pick Published once they fill it. */
  publishedCount?: number;
  onCollectionChange?: (collectionId: string | null) => void;
  /** Opens the analytics panel from the Views property. */
  onOpenAnalytics?: () => void;
  autoFocusTitle?: boolean;
  /** The text. */
  children?: ReactNode;
  /** What follows the text on the full page. */
  after?: ReactNode;
};

const textClass = cn("text-sm leading-[18px]", notion.text);
const valueClass = cn(
  "-mx-1.5 inline-flex min-h-[30px] min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.hover,
  textClass,
);
const staticClass = cn("inline-flex min-w-0 items-center gap-1.5", textClass);

function Row({
  icon: Icon,
  label,
  top = false,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  /** For a value of several lines: the label stays level with the first. */
  top?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-h-[34px]", top ? "items-start py-0.5" : "items-center")}>
      <dt className={cn("flex w-32 shrink-0 items-center gap-2 text-sm leading-[18px] sm:w-[150px]", top && "h-[30px]", notion.label)}>
        <Icon className={cn("size-4 shrink-0", notion.icon)} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="flex min-w-0 flex-1 flex-wrap items-center">{children}</dd>
    </div>
  );
}

function Check({ on }: { on: boolean }) {
  return on ? <span className="ml-auto pl-3 text-xs">✓</span> : null;
}

function StatusValue({
  workspaceSlug,
  status,
  publishedCount,
  onChange,
}: {
  workspaceSlug: string;
  status: ArticleStatus;
  publishedCount?: number;
  onChange?: (status: ArticleStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const shown = (
    <Tag className={notionChip[status === "published" ? "green" : "gray"].chip}>{ARTICLE_STATUS_LABELS[status]}</Tag>
  );
  if (!onChange) return shown;
  const full = status === "draft" && publishedCount !== undefined && publishFull(publishedCount);
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label={`Status: ${ARTICLE_STATUS_LABELS[status]}`} className={valueClass}>
            {shown}
          </button>
        </PopoverTrigger>
        <PopoverContent list align="start" className="w-fit min-w-0">
          <PopoverList>
            {(["draft", "published"] as const).map((option) => {
              const locked = full && option === "published";
              const item = (
                <PopoverListItem
                  key={option}
                  role="menuitemradio"
                  aria-checked={option === status}
                  onClick={() => {
                    setOpen(false);
                    if (locked) setPlansOpen(true);
                    else onChange(option);
                  }}
                >
                  <span className={cn("inline-flex", locked && "mr-3 opacity-60")}>
                    <ArticleStatusChip status={option} large />
                  </span>
                  {locked ? (
                    <>
                      <FullLockTag className="ml-auto" />
                      <span className="sr-only">. Every published spot on the free plan is taken. View plans</span>
                    </>
                  ) : (
                    <Check on={option === status} />
                  )}
                </PopoverListItem>
              );
              return locked ? (
                <PublishFullHover key={option} published={publishedCount}>
                  {item}
                </PublishFullHover>
              ) : (
                item
              );
            })}
          </PopoverList>
        </PopoverContent>
      </Popover>
      {full ? (
        <Pricing slug={workspaceSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}
    </>
  );
}

function CollectionValue({
  collections,
  value,
  onChange,
}: {
  collections: HelpAdminCollection[];
  value: string | null;
  onChange?: (collectionId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = collections.find((collection) => collection.id === value);
  const shown = (
    <>
      {selected ? (
        <HelpCollectionIcon icon={selected.icon} className="size-3.5 shrink-0 text-[#4A9BEA]" />
      ) : (
        <NoCollectionIcon className={cn("size-3.5 shrink-0", notion.icon)} />
      )}
      <span className="truncate">{selected?.name ?? "No collection"}</span>
    </>
  );
  if (!onChange) return <span className={staticClass}>{shown}</span>;
  const pick = (next: string | null) => {
    setOpen(false);
    if (next !== value) onChange(next);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Collection: ${selected?.name ?? "No collection"}`} className={valueClass}>
          {shown}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {collections.map((collection) => (
            <PopoverListItem key={collection.id} role="menuitemradio" aria-checked={collection.id === value} onClick={() => pick(collection.id)}>
              <HelpCollectionIcon icon={collection.icon} className="size-4 shrink-0 text-[#4A9BEA]" />
              <span className="max-w-56 truncate text-sm">{collection.name}</span>
              <Check on={collection.id === value} />
            </PopoverListItem>
          ))}
          <PopoverListItem role="menuitemradio" aria-checked={value === null} onClick={() => pick(null)}>
            <NoCollectionIcon className="size-4 shrink-0" />
            <span className="text-sm">No collection</span>
            <Check on={value === null} />
          </PopoverListItem>
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** An article laid out like a request, the same in the side peek and on its own: icon, title, properties, then the text. */
export function ArticleDocument({
  workspaceSlug,
  title,
  summary,
  status,
  collectionId,
  collections,
  slug,
  articleId,
  createdAt,
  authors,
  languages,
  address: addressValue,
  stats,
  onTitleChange,
  onTitleDone,
  onTitleEnter,
  onSummaryChange,
  onStatusChange,
  publishedCount,
  onCollectionChange,
  onOpenAnalytics,
  autoFocusTitle,
  children,
  after,
}: ArticleDocumentProps) {
  const titleClass = cn(peekTitleClass, "[field-sizing:content]", notion.text);
  const url = slug ? articleUrl(workspaceSlug, slug) : null;
  const address = url?.replace(/^https?:\/\//, "");

  return (
    <article className={cn(peekColumn, "flex min-w-0 flex-col pt-3 pb-20", notion.font)}>
      <div className="pt-3.5 pb-2.5">
        {onTitleChange ? (
          <EditableTitle
            value={title}
            onChange={onTitleChange}
            onEnter={() => {
              onTitleDone?.();
              onTitleEnter?.();
            }}
            onFocusChange={(focused) => {
              if (!focused) onTitleDone?.();
            }}
            autoFocus={autoFocusTitle}
            className={titleClass}
          />
        ) : (
          <h1 className={cn("m-0", titleClass)}>{title || "Untitled"}</h1>
        )}
      </div>

      <dl aria-label="Article properties" className="flex flex-col pb-3.5 [&>div]:min-h-8">
        <Row icon={StatusPropIcon} label="Status">
          <StatusValue workspaceSlug={workspaceSlug} status={status} publishedCount={publishedCount} onChange={onStatusChange} />
        </Row>
        <Row icon={DocsIcon} label="Collection">
          <CollectionValue collections={collections} value={collectionId} onChange={onCollectionChange} />
        </Row>
        <Row icon={ArticleIcon} label="Summary">
          {onSummaryChange ? (
            <TextareaAutosize
              value={summary}
              onChange={(event) => onSummaryChange(event.target.value.replace(/\s*\n\s*/g, " "))}
              onKeyDown={(event) => {
                if ((event.key === "Enter" && !event.nativeEvent.isComposing) || event.key === "Escape") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              aria-label="Summary"
              placeholder="Empty"
              maxLength={300}
              minRows={1}
              className={cn(
                "w-full resize-none overflow-hidden border-0 bg-transparent py-1.5 outline-none placeholder:text-[#C7C6C4] dark:placeholder:text-[#5A5A5A]",
                textClass,
              )}
            />
          ) : (
            <span className={cn(staticClass, "truncate", !summary && notion.placeholder)}>{summary || "Empty"}</span>
          )}
        </Row>
        <Row icon={PersonPropIcon} label="Authors">
          {authors}
        </Row>
        {languages ? (
          <Row icon={LanguagesIcon} label="Languages">
            {languages}
          </Row>
        ) : null}
        <Row icon={CalendarPropIcon} label="Created">
          <span className={staticClass} suppressHydrationWarning>
            {createdAt ? longDate.format(new Date(createdAt)) : <span className={notion.placeholder}>Not saved yet</span>}
          </span>
        </Row>
        <Row icon={EyePropIcon} label="Views">
          <ViewsProperty workspaceSlug={workspaceSlug} articleId={articleId} viewCount={stats.viewCount} onOpen={onOpenAnalytics} />
        </Row>
        <Row icon={LikeIcon} label="Helpful">
          <HelpfulProperty workspaceSlug={workspaceSlug} articleId={articleId} stats={stats} />
        </Row>
        <Row icon={DomainIcon} label="Address" top={Boolean(addressValue)}>
          {addressValue ? (
            addressValue
          ) : !address ? (
            <span className={cn(staticClass, notion.placeholder)}>Set once saved</span>
          ) : status === "published" ? (
            <a href={url!} target="_blank" rel="noreferrer" className={cn(textClass, "truncate", notion.link)}>
              {address}
            </a>
          ) : (
            // Nothing to open until it is published.
            <span className={cn(staticClass, "truncate", notion.faint)}>{address}</span>
          )}
        </Row>
      </dl>

      <div className={cn("flex flex-col gap-1 border-t pt-5 pb-6", notion.divider)}>{children}</div>
      {after}
    </article>
  );
}

const sectionHeading = cn("m-0 text-xl font-semibold leading-7 tracking-[-0.01em]", notion.text);

/** What readers said about the article. */
export function ReaderFeedback({
  stats,
}: {
  stats: Pick<HelpAdminArticle, "helpfulCount" | "notHelpfulCount">;
}) {
  const ratio = helpfulRatio(stats);
  const votes = stats.helpfulCount + stats.notHelpfulCount;
  const rows = [
    { label: "Found it helpful", Icon: LikeIcon, tone: "text-[#6C9B7D]", bar: "bg-[#6C9B7D]", count: stats.helpfulCount },
    { label: "Didn’t help", Icon: DislikeIcon, tone: "text-[#E5737A]", bar: "bg-[#E5737A]", count: stats.notHelpfulCount },
  ];
  return (
    <section aria-label="Reader feedback" className={cn("border-t pt-6", notion.divider)}>
      <div className="flex flex-wrap items-baseline gap-x-2.5 pb-2">
        <h2 className={sectionHeading}>Reader feedback</h2>
        {ratio === null ? null : (
          <span className={cn("text-sm", notion.faint)}>
            {votes} {votes === 1 ? "vote" : "votes"} · {ratio}% helpful
          </span>
        )}
      </div>
      {ratio === null ? (
        <p className={cn("m-0 py-2 text-sm", notion.faint)}>No votes yet. Readers are asked at the end of the article.</p>
      ) : (
        rows.map(({ label, Icon, tone, bar, count }) => {
          const share = Math.round((count / votes) * 100);
          return (
            <div key={label} className="flex h-10 items-center">
              <Icon className={cn("size-4 shrink-0", tone)} />
              <span className={cn("w-32 shrink-0 pl-4 text-[15px] whitespace-nowrap sm:w-[190px]", notion.text)}>{label}</span>
              <Meter value={share} color={bar} className="h-1.5 min-w-0 flex-1 shrink" />
              <span className={cn("w-20 shrink-0 text-right text-[13px] tabular-nums", notion.label)}>
                {count} {count === 1 ? "vote" : "votes"}
              </span>
              <span className={cn("w-12 shrink-0 text-right text-[13px] tabular-nums sm:w-[60px]", notion.faint)}>{share}%</span>
            </div>
          );
        })
      )}
    </section>
  );
}

/** The other articles beside this one. */
export function MoreArticles({
  heading,
  articles,
  hrefFor,
  newHref,
  onGo,
}: {
  heading: string;
  articles: HelpAdminArticle[];
  hrefFor: (articleId: string) => string;
  newHref: string;
  /** Takes over a plain click, to save first. */
  onGo: (href: string) => void;
}) {
  const go = (href: string) => (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onGo(href);
  };
  return (
    <section aria-label={heading} className="pt-9">
      <h2 className={cn(sectionHeading, "pb-2")}>{heading}</h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {articles.map((article) => (
          <li key={article.id} className="flex h-9 items-center gap-[18px]">
            <DocPropIcon className={cn("size-4 shrink-0", notion.icon)} />
            <Link
              href={hrefFor(article.id)}
              onClick={go(hrefFor(article.id))}
              className={cn("min-w-0 flex-1 truncate text-[15px] leading-5", notion.text, notion.link)}
            >
              {article.title || "Untitled"}
            </Link>
            <span className={cn("hidden w-[90px] shrink-0 text-right text-[13px] tabular-nums sm:block", notion.faint)}>
              {article.viewCount === 0 ? "No views" : `${article.viewCount.toLocaleString("en-US")} ${article.viewCount === 1 ? "view" : "views"}`}
            </span>
            <ShortDay value={article.updatedAt} className={cn("w-20 shrink-0 text-right text-[13px]", notion.faint)} />
          </li>
        ))}
        <li className="flex h-9 items-center">
          <Link href={newHref} onClick={go(newHref)} className={cn("flex items-center gap-[18px] text-[15px]", notion.faint)}>
            <Plus aria-hidden className="size-4" />
            New article
          </Link>
        </li>
      </ul>
    </section>
  );
}
