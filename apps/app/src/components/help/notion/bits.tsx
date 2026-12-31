"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion, notionChip } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";
import { publicBoardUrlForWorkspace } from "@/config/nav";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import { helpfulRatio, type HelpAdminArticle } from "../types";
import { ARTICLE_STATUS_LABELS, type ArticleStatus } from "./view";

export function ArticleStatusIcon({ status, className }: { status: ArticleStatus; className?: string }) {
  if (status === "published") return <StatusIcon status="completed" className={className} />;
  return <StatusIcon status="pending" mono className={cn(notion.icon, className)} />;
}

export function ArticleStatusChip({ status, large = false }: { status: ArticleStatus; large?: boolean }) {
  const color = notionChip[status === "published" ? "green" : "gray"];
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 whitespace-nowrap",
        large ? "h-[22px] text-sm leading-[18px]" : "h-5 text-xs",
        color.chip,
      )}
    >
      <span aria-hidden className={cn("shrink-0 rounded-full", large ? "size-2" : "size-1.5", color.dot)} />
      <span className="truncate">{ARTICLE_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function ArticleAuthor({ id, name, image }: { id: string; name: string | null; image: string | null }) {
  const shown = name || "Unknown";
  return (
    <>
      <Avatar className="relative size-5 shrink-0 bg-muted">
        <AvatarImage src={image || randomAvatarUrl(id)} alt="" />
        <AvatarFallback className="text-[9px]">{getInitials(shown)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 truncate">{shown}</span>
    </>
  );
}

/** Green from 70% helpful, amber from 40%, red below. */
export function helpfulColor(ratio: number) {
  return ratio >= 70 ? "bg-[#6C9B7D]" : ratio >= 40 ? "bg-[#C99A4B]" : "bg-[#E5737A]";
}

export function Meter({ value, color, className }: { value: number; color: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-1 shrink-0 overflow-hidden rounded-[999px] bg-[#37352F]/[0.08] dark:bg-white/[0.08]", className)}>
      <span className={cn("h-full rounded-[999px]", color)} style={{ width: `${value}%` }} />
    </span>
  );
}

export function Helpful({
  article,
  votes = false,
}: {
  article: Pick<HelpAdminArticle, "helpfulCount" | "notHelpfulCount">;
  /** Also say how many votes the share is from. */
  votes?: boolean;
}) {
  const ratio = helpfulRatio(article);
  if (ratio === null) return <span className={cn("truncate", notion.placeholder)}>No votes</span>;
  const total = article.helpfulCount + article.notHelpfulCount;
  return (
    <span className="flex min-w-0 items-center gap-2 tabular-nums" title={`${article.helpfulCount} helpful, ${article.notHelpfulCount} not helpful`}>
      <Meter value={ratio} color={helpfulColor(ratio)} className="w-14" />
      <span className={cn(ratio < 40 && "text-[#C4554D] dark:text-[#E16F64]")}>{ratio}%</span>
      {votes ? <span className={cn("truncate text-xs", notion.faint)}>{total} {total === 1 ? "vote" : "votes"}</span> : null}
    </span>
  );
}

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dayWithYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** "Today", "Dec 18", or with the year once it isn't this one. */
export function shortDay(value: string | Date) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  return (date.getFullYear() === now.getFullYear() ? day : dayWithYear).format(date);
}

/** In the reader's own zone, so it is only written once in the browser. */
export function ShortDay({ value, className }: { value: string | Date; className?: string }) {
  const inBrowser = useInBrowser();
  return (
    <time dateTime={new Date(value).toISOString()} className={className}>
      {inBrowser ? shortDay(value) : ""}
    </time>
  );
}

export function articleUrl(workspaceSlug: string, slug: string) {
  return `${publicBoardUrlForWorkspace(workspaceSlug)}/help/articles/${slug}`;
}
