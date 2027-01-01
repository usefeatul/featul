"use client";

import { BarTip } from "@/components/requests/page/RequestBar";
import React from "react";
import Link from "next/link";
import { Drawer } from "vaul";
import { Illustration, type IllustrationName } from "@featul/ui/components/illustration";
import { cn } from "@featul/ui/lib/utils";
import { CommentsIcon, IdeaIcon, LoaderIcon, SearchIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { loadPortalIdeas, searchPortalIdeas, type PortalIdeaSearch } from "@/lib/portal-ideas.actions";
import { normalizeRoadmapStatus, type RoadmapStatus } from "@/lib/roadmap";
import { encodeArray } from "@/utils/request";
import type { RequestItemData } from "@/types/request";
import { useVisibleHeight } from "../CreatePostPage";
import { portalStatusLabel } from "../StatusChip";

/** The statuses offered to browse by, in the order people look for them. */
const BROWSE: RoadmapStatus[] = ["planned", "progress", "completed", "review", "pending"];

/** A status filter shown inside the search box, in its Notion colour. */
const TOKEN: Partial<Record<RoadmapStatus, string>> = {
  planned: "bg-[#EAE4F2] text-[#6940A5]",
  progress: "bg-[#FBF3DB] text-[#956400]",
  completed: "bg-[#DBEDDB] text-[#2B593F]",
  review: "bg-[#D3E5EF] text-[#28456C]",
};

const RECENT_LIMIT = 5;
const recentKey = (slug: string) => `portal-recent-searches:${slug}`;

function readRecent(slug: string): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(recentKey(slug)) || "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, RECENT_LIMIT) : [];
  } catch {
    return [];
  }
}

function writeRecent(slug: string, list: string[]) {
  try {
    window.localStorage.setItem(recentKey(slug), JSON.stringify(list));
  } catch {
    // Storage blocked: searches just aren't remembered.
  }
}

/** The words they typed, in bold wherever the title has them. */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "i"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-bold">
            {part}
          </strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

const sectionLabel = cn("m-0 px-4 text-xs font-medium leading-4", notion.faint);

function ClockIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-[15px] shrink-0 text-[#B4B4B0] dark:text-[#6B6B6B]">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CrossIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className={className}>
      <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** A search that found nothing (Paper "Search 1c" and "1e"): the drawing, what happened, what to do next. */
function SearchEmpty({
  illustration,
  title,
  text,
  children,
}: {
  illustration: IllustrationName;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 py-10 text-center">
      <Illustration name={illustration} size={80} />
      <p className={cn("m-0 mt-4 text-base font-semibold leading-[22px] [overflow-wrap:anywhere]", notion.text)}>{title}</p>
      <p className={cn("m-0 mt-1.5 max-w-[270px] text-sm leading-5 text-balance", notion.label)}>{text}</p>
      <div className="mt-5 flex flex-col items-center gap-3">{children}</div>
    </div>
  );
}

type Result = PortalIdeaSearch & { query: string; scope: RoadmapStatus | null };

/**
 * Search on a phone (Paper "Search 1a, 1b, 1c, 1e"), as a full page like the composer: the box
 * and Cancel at the top, then statuses to browse, recent searches and popular ideas before
 * typing; live results as they type; and a drawing with a way forward when nothing matches.
 */
export function MobileSearchSheet({
  open,
  onOpenChange,
  workspaceSlug,
  initialQuery,
  status,
  statusCounts,
  totalCount,
  linkPrefix,
  onSubmit,
  onBrowse,
  onShare,
  onVoteChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceSlug: string;
  /** What the list is searching for now. */
  initialQuery: string;
  /** The list's status filter, which the search starts inside. */
  status: RoadmapStatus | null;
  statusCounts: Partial<Record<string, number>>;
  totalCount: number;
  linkPrefix: string;
  /** Show these results in the list. */
  onSubmit: (query: string, status: RoadmapStatus | null) => void;
  /** Show one status in the list. */
  onBrowse: (status: RoadmapStatus) => void;
  /** Share a new idea with this title. */
  onShare: (title: string) => void;
  onVoteChange?: (id: string, upvotes: number, hasVoted: boolean) => void;
}) {
  const height = useVisibleHeight(open);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState(initialQuery);
  const [scope, setScope] = React.useState<RoadmapStatus | null>(status);
  const [recent, setRecent] = React.useState<string[]>([]);
  const [popular, setPopular] = React.useState<RequestItemData[] | null>(null);
  const [result, setResult] = React.useState<Result | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  const requestRef = React.useRef(0);

  // Each time it opens, it starts from what the list shows.
  React.useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setScope(status);
    setRecent(readRecent(workspaceSlug));
  }, [open, initialQuery, status, workspaceSlug]);

  React.useEffect(() => {
    if (!open || popular !== null) return;
    loadPortalIdeas({ workspaceSlug, page: 1, order: "likes" })
      // Pinned ideas lead the list's order; popular means the most votes.
      .then((items) => setPopular(items.filter((i) => !i.isPinned).sort((a, b) => b.upvotes - a.upvotes).slice(0, 3)))
      .catch(() => setPopular([]));
  }, [open, popular, workspaceSlug]);

  const q = query.trim();
  React.useEffect(() => {
    if (!open || !q) {
      requestRef.current += 1;
      setResult(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    const id = ++requestRef.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      searchPortalIdeas({ workspaceSlug, search: q, status: scope ? encodeArray([scope]) : undefined })
        .then((found) => {
          if (id !== requestRef.current) return;
          setResult({ ...found, query: q, scope });
          setFailed(false);
        })
        .catch(() => {
          if (id === requestRef.current) setFailed(true);
        })
        .finally(() => {
          if (id === requestRef.current) setLoading(false);
        });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open, q, scope, workspaceSlug, retry]);

  const remember = (value: string) => {
    const text = value.trim();
    if (!text) return;
    const next = [text, ...recent.filter((r) => r.toLowerCase() !== text.toLowerCase())].slice(0, RECENT_LIMIT);
    setRecent(next);
    writeRecent(workspaceSlug, next);
  };

  const forget = (value: string) => {
    const next = recent.filter((r) => r !== value);
    setRecent(next);
    writeRecent(workspaceSlug, next);
  };

  const close = () => onOpenChange(false);
  const submit = () => {
    remember(q);
    onSubmit(q, scope);
    close();
  };
  const share = (title: string) => {
    remember(title);
    close();
    onShare(title);
  };
  const clear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const vote = (id: string, upvotes: number, hasVoted: boolean) => {
    setResult((r) => (r ? { ...r, items: r.items.map((i) => (i.id === id ? { ...i, upvotes, hasVoted } : i)) } : r));
    setPopular((p) => (p ? p.map((i) => (i.id === id ? { ...i, upvotes, hasVoted } : i)) : p));
    onVoteChange?.(id, upvotes, hasVoted);
  };

  const scopeLabel = scope ? portalStatusLabel(scope) : "";
  // Results for an earlier spelling stay up (dimmed) until the new ones arrive.
  const shown = q && result ? result : null;
  const stale = loading && shown !== null && (shown.query !== q || shown.scope !== scope);

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} handleOnly repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content
          aria-describedby={undefined}
          style={height ? { height } : undefined}
          className={cn("fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-background outline-none", notion.font)}
        >
          <Drawer.Title className="sr-only">Search ideas</Drawer.Title>

          <div className="flex shrink-0 items-center gap-2.5 px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-2.5">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-[10px] bg-[#F1F1EF] pr-2 pl-2.5 shadow-[inset_0_0_0_1.5px_#2383E2] dark:bg-white/[0.06]">
              {loading ? (
                <LoaderIcon aria-hidden className={cn("size-[15px] shrink-0 animate-spin", notion.icon)} />
              ) : (
                <SearchIcon aria-hidden className={cn("size-[15px] shrink-0", notion.icon)} />
              )}
              {scope ? (
                <span
                  className={cn(
                    "flex h-[26px] shrink-0 items-center gap-1 rounded-md pr-1 pl-1.5 text-[13px] font-semibold leading-4 dark:bg-white/10 dark:text-white/85",
                    TOKEN[scope] ?? "bg-[#E3E2E0] text-[#32302C]",
                  )}
                >
                  <StatusIcon status={scope} className="size-3 shrink-0" />
                  {scopeLabel}
                  <BarTip label="Search every status">
                    <button
                      type="button"
                      onClick={() => {
                        setScope(null);
                        inputRef.current?.focus();
                      }}
                      aria-label={`Search every status, not just ${scopeLabel}`}
                      className="flex size-4 cursor-pointer items-center justify-center rounded opacity-70 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <CrossIcon className="size-2.5" />
                    </button>
                  </BarTip>
                </span>
              ) : null}
              <input
                ref={inputRef}
                autoFocus
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    submit();
                  } else if (event.key === "Backspace" && !query && scope) {
                    setScope(null);
                  }
                }}
                placeholder={
                  scope ? `Search ${scopeLabel} ideas` : `Search ${totalCount.toLocaleString("en-US")} ${totalCount === 1 ? "idea" : "ideas"}`
                }
                aria-label="Search ideas"
                className={cn(
                  "h-full min-w-0 flex-1 bg-transparent text-base leading-[22px] outline-none [&::-webkit-search-cancel-button]:hidden",
                  "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
                  notion.text,
                )}
              />
              {query ? (
                <BarTip label="Clear search">
                  <button
                    type="button"
                    onClick={clear}
                    aria-label="Clear search"
                    className="flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#B4B4B0] text-white focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/30"
                  >
                    <CrossIcon className="size-2" />
                  </button>
                </BarTip>
              ) : null}
            </label>
            <button
              type="button"
              onClick={close}
              className={cn("-mr-1 h-9 shrink-0 cursor-pointer rounded-lg px-1 text-base leading-5 focus-visible:outline-2 focus-visible:outline-ring", notion.label)}
            >
              Cancel
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            {!q ? (
              <>
                {/* Paper "Search 1a": statuses to browse, recent searches, popular ideas. */}
                <div role="list" aria-label="Browse by status" className="flex shrink-0 gap-2 overflow-x-auto px-4 pt-0.5 pb-2.5 scrollbar-hide">
                  {BROWSE.filter((s) => (statusCounts[s] ?? 0) > 0).map((s) => (
                    <button
                      key={s}
                      role="listitem"
                      type="button"
                      onClick={() => {
                        onBrowse(s);
                        close();
                      }}
                      className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#F1F1EF] px-[11px] text-[13px] leading-4 focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/[0.06]"
                    >
                      <StatusIcon status={s} className="size-[13px] shrink-0" />
                      <span className={cn("font-medium", notion.text)}>{portalStatusLabel(s)}</span>
                      <span className={cn("tabular-nums text-xs", notion.faint)}>{statusCounts[s]}</span>
                    </button>
                  ))}
                </div>

                {recent.length > 0 ? (
                  <section aria-label="Recent searches" className="flex shrink-0 flex-col pt-1.5">
                    <div className="flex items-center justify-between pr-4 pb-0.5">
                      <h2 className={sectionLabel}>Recent</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setRecent([]);
                          writeRecent(workspaceSlug, []);
                        }}
                        className={cn("cursor-pointer text-xs leading-4", notion.faint)}
                      >
                        Clear all
                      </button>
                    </div>
                    {recent.map((r) => (
                      <div key={r} className="flex h-[42px] items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(r);
                            inputRef.current?.focus();
                          }}
                          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-3 pl-4 text-left focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <ClockIcon />
                          <span className={cn("min-w-0 truncate text-[15px] leading-5", notion.text)}>{r}</span>
                        </button>
                        <BarTip label="Remove from recent">
                          <button
                            type="button"
                            onClick={() => forget(r)}
                            aria-label={`Remove “${r}” from recent searches`}
                            className="flex h-full w-11 shrink-0 cursor-pointer items-center justify-center text-[#B4B4B0] focus-visible:outline-2 focus-visible:outline-ring dark:text-[#6B6B6B]"
                          >
                            <CrossIcon className="size-2.5" />
                          </button>
                        </BarTip>
                      </div>
                    ))}
                  </section>
                ) : null}

                {popular && popular.length > 0 ? (
                  <section aria-label="Popular ideas" className="flex shrink-0 flex-col pt-2.5">
                    <h2 className={cn(sectionLabel, "flex items-center gap-1.5 pb-0.5")}>
                      <svg aria-hidden viewBox="0 0 12 12" className="size-3 text-[#D9730D]">
                        <path d="M6.6 1C7 3 9.5 4.2 9.5 7.2A3.5 3.5 0 0 1 2.5 7.2C2.5 5.6 3.4 4.6 4.2 4c0 1.2.6 1.9 1.3 2.1C5.3 4.3 5.6 2.3 6.6 1z" fill="currentColor" />
                      </svg>
                      Popular
                    </h2>
                    {popular.map((item) => (
                      <Link
                        key={item.id}
                        href={`${linkPrefix}/${item.slug}`}
                        onClick={close}
                        className="flex min-h-11 items-center gap-2.5 px-4 py-2 focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <StatusIcon status={normalizeRoadmapStatus(item.roadmapStatus || "pending")} className="size-[13px] shrink-0" />
                        <span className={cn("min-w-0 flex-1 text-[15px] leading-5", notion.text)}>{item.title}</span>
                        <span className="flex h-[26px] shrink-0 items-center gap-1 rounded-[7px] px-2 text-xs font-semibold leading-4 shadow-[inset_0_0_0_1px_#E9E9E7] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
                          <svg aria-hidden viewBox="0 0 12 12" className="size-[9px]">
                            <path d="M6 2.2 10 7.4H2z" fill="currentColor" />
                          </svg>
                          <span className={cn("tabular-nums", notion.text)}>{item.upvotes}</span>
                          <span className="sr-only"> upvotes</span>
                        </span>
                      </Link>
                    ))}
                  </section>
                ) : null}
              </>
            ) : failed && !shown ? (
              <div className={cn("flex flex-1 items-center justify-center p-8 text-sm", notion.faint)}>
                <button type="button" onClick={() => setRetry((n) => n + 1)} className="cursor-pointer underline-offset-2 hover:underline">
                  Couldn&apos;t search. Try again
                </button>
              </div>
            ) : !shown ? null : shown.total > 0 ? (
              // Paper "Search 1b": live results, with a way to share it when none is right.
              <div className={cn("flex flex-col pb-4 transition-opacity", stale && "opacity-50")}>
                <div className="flex items-center justify-between px-4 pt-0.5 pb-0.5">
                  <span className={cn("text-xs font-medium tabular-nums leading-4", notion.faint)} aria-live="polite">
                    {shown.total.toLocaleString("en-US")} {shown.total === 1 ? "idea" : "ideas"}
                  </span>
                  <span className={cn("text-xs leading-4", notion.faint)}>Most voted</span>
                </div>
                {shown.items.map((item) => {
                  const s = normalizeRoadmapStatus(item.roadmapStatus || "pending");
                  return (
                    <div key={item.id} className="relative flex items-center gap-3 px-4 py-[9px]">
                      <Link
                        href={`${linkPrefix}/${item.slug}`}
                        onClick={() => {
                          remember(shown.query);
                          close();
                        }}
                        aria-label={item.title}
                        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                        <span className={cn("text-[15px] font-medium leading-5 [overflow-wrap:anywhere]", notion.text)}>
                          <Highlight text={item.title} query={shown.query} />
                        </span>
                        <span className={cn("flex items-center gap-[5px] text-xs leading-4", notion.label)}>
                          <StatusIcon status={s} className="size-3 shrink-0" />
                          {portalStatusLabel(s)}
                          {item.commentCount > 0 ? (
                            <>
                              <span aria-hidden className="text-[#D3D1CB] dark:text-[#5A5A5A]">
                                ·
                              </span>
                              <CommentsIcon aria-hidden className="size-3 shrink-0 text-[#529CCA]" />
                              <span className="tabular-nums">
                                {item.commentCount}
                                <span className="sr-only"> comments</span>
                              </span>
                            </>
                          ) : null}
                        </span>
                      </div>
                      <div className="relative z-10 shrink-0">
                        <UpvoteButton
                          postId={item.id}
                          upvotes={item.upvotes}
                          hasVoted={item.hasVoted}
                          orientation="vertical"
                          className="h-[42px] w-10 rounded-[9px] font-semibold"
                          onChange={(next) => vote(item.id, next.upvotes, next.hasVoted)}
                        />
                      </div>
                    </div>
                  );
                })}
                {shown.total > shown.items.length ? (
                  <button
                    type="button"
                    onClick={submit}
                    className={cn("mx-4 mt-1 h-10 cursor-pointer rounded-[10px] text-sm font-medium leading-5 focus-visible:outline-2 focus-visible:outline-ring", notion.label)}
                  >
                    See all {shown.total.toLocaleString("en-US")} in the list
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => share(shown.query)}
                  className="mx-4 mt-1.5 flex h-11 cursor-pointer items-center gap-2.5 rounded-[10px] bg-[#F9F9F8] px-3 text-left focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/[0.035]"
                >
                  <IdeaIcon aria-hidden className="size-4 shrink-0 text-[#CB912F]" />
                  <span className={cn("min-w-0 flex-1 truncate text-sm leading-5", notion.label)}>
                    Not it? <span className="font-semibold text-primary">Share “{shown.query}”</span>
                  </span>
                  <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0 text-[#B4B4B0]">
                    <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ) : shown.scope && (shown.elsewhere ?? 0) > 0 ? (
              // Paper "Search 1e": nothing in this status, but other statuses have some.
              <SearchEmpty
                illustration="search"
                title={`No ${portalStatusLabel(shown.scope)} ideas match “${shown.query}”`}
                text={`${shown.elsewhere} ${shown.elsewhere === 1 ? "idea in another status does" : "ideas in other statuses do"}.`}
              >
                <button
                  type="button"
                  onClick={() => setScope(null)}
                  className={cn(
                    "flex h-[42px] cursor-pointer items-center gap-2 rounded-[11px] bg-background px-4 text-[15px] font-semibold leading-5 shadow-[inset_0_0_0_1px_#E3E2E0,0_1px_2px_rgba(0,0,0,0.04)] focus-visible:outline-2 focus-visible:outline-ring dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]",
                    notion.text,
                  )}
                >
                  <SearchIcon aria-hidden className="size-3.5" />
                  Search every status
                  <span className={cn("text-[13px] font-medium tabular-nums", notion.faint)}>{shown.elsewhere}</span>
                </button>
                <button type="button" onClick={() => share(shown.query)} className={cn("cursor-pointer text-sm leading-5", notion.label)}>
                  or <span className="font-semibold text-primary">share “{shown.query}”</span>
                </button>
              </SearchEmpty>
            ) : (
              // Paper "Search 1c": nothing anywhere, so offer to share it.
              <SearchEmpty
                illustration="noMatch"
                title={`No ideas match “${shown.query}”`}
                text="Try fewer or different words, or share it so others can vote."
              >
                <button
                  type="button"
                  onClick={() => share(shown.query)}
                  className="flex h-[42px] max-w-[300px] cursor-pointer items-center gap-2 rounded-[11px] bg-primary px-[18px] text-[15px] font-semibold leading-5 text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <IdeaIcon aria-hidden className="size-4 shrink-0" />
                  <span className="truncate">Share “{shown.query}”</span>
                </button>
                <button type="button" onClick={clear} className={cn("cursor-pointer text-sm font-medium leading-5", notion.label)}>
                  Clear search
                </button>
              </SearchEmpty>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
