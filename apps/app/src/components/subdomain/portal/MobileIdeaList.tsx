"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar as UiAvatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { CommentsIcon, LoaderIcon, PinIcon, SearchIcon, StarIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";
import { UpvoteButton } from "@/components/upvote/UpvoteButton";
import { ROADMAP_STATUSES, normalizeRoadmapStatus, type RoadmapStatus } from "@/lib/roadmap";
import { loadPortalIdeas } from "@/lib/portal-ideas.actions";
import { parseRoadmapStatusFilter } from "@/utils/subdomain/status";
import { encodeArray } from "@/utils/request";
import type { RequestItemData } from "@/types/request";
import { boardDotClass } from "../DomainSidebar";
import { portalStatusLabel } from "../StatusChip";
import { usePortalData } from "../PortalDataProvider";
import { RoadmapFilterSheet } from "../roadmap/RoadmapFilterSheet";
import CreatePostModal from "../CreatePostModal";
import { MobileSearchSheet } from "./MobileSearchSheet";

type Board = { id: string; name: string; slug: string; postCount?: number; hidePublicMemberIdentity?: boolean };
type Order = "likes" | "newest" | "oldest";
type Filter = "all" | RoadmapStatus;

const SORTS: Array<{ value: Order; label: string }> = [
  { value: "likes", label: "Most voted" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

const STATUS_ORDER: RoadmapStatus[] = ["pending", "review", "planned", "progress", "completed", "closed"];
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All ideas" },
  ...STATUS_ORDER.filter((s) => (ROADMAP_STATUSES as readonly string[]).includes(s)).map((s) => ({
    value: s as Filter,
    label: portalStatusLabel(s),
  })),
];

/** Soft Notion colours for someone without a photo, picked by their id so they keep theirs. */
const AVATAR_TINTS = [
  "bg-[#FBE4E4] text-[#C4554D]",
  "bg-[#DBEDDB] text-[#448361]",
  "bg-[#E8DEEE] text-[#9065B0]",
  "bg-[#FBF3DB] text-[#B7860B]",
  "bg-[#D3E5EF] text-[#337EA9]",
  "bg-[#FAEBDD] text-[#D9730D]",
  "bg-[#F4DFEB] text-[#C14C8A]",
];

function tintFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_TINTS[Math.abs(hash) % AVATAR_TINTS.length];
}

function Avatar({ name, image, seed }: { name: string; image?: string | null; seed: string }) {
  if (image) {
    return (
      <UiAvatar className="size-4 shrink-0 rounded-full after:hidden">
        <AvatarImage src={image} alt="" />
        <AvatarFallback className={cn("text-[9px]", tintFor(seed))}>{(name.trim().charAt(0) || "?").toUpperCase()}</AvatarFallback>
      </UiAvatar>
    );
  }
  return (
    <span
      aria-hidden
      className={cn("flex size-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold leading-none", tintFor(seed))}
    >
      {(name.trim().charAt(0) || "?").toUpperCase()}
    </span>
  );
}

function Tag({ kind }: { kind: "pinned" | "featured" }) {
  return kind === "pinned" ? (
    <span className="flex h-5 w-fit items-center gap-1 rounded-md bg-[#FBE4E4] px-[7px] text-xs font-medium leading-4 text-[#C4554D] dark:bg-[#E16F64]/15 dark:text-[#EE8A80]">
      <PinIcon aria-hidden className="size-3" />
      Pinned
    </span>
  ) : (
    <span className="flex h-5 w-fit items-center gap-1 rounded-md bg-[#FBF3DB] px-[7px] text-xs font-medium leading-4 text-[#B7860B] dark:bg-[#CB912F]/15 dark:text-[#E0B04F]">
      <StarIcon aria-hidden className="size-3" />
      Featured
    </span>
  );
}

const Dot = () => <span aria-hidden className="text-[#D3D1CB] dark:text-[#5A5A5A]">·</span>;

/** One idea on a phone (Paper "Feed 1e"): a tag when it's pinned or featured, the whole title, who asked, its status and comments, and the upvote. */
function MobileIdeaRow({
  item,
  href,
  hideIdentity,
  onVoteChange,
}: {
  item: RequestItemData;
  href: string;
  hideIdentity: boolean;
  onVoteChange?: (id: string, upvotes: number, hasVoted: boolean) => void;
}) {
  const status = normalizeRoadmapStatus(item.roadmapStatus || "pending");
  const name = hideIdentity ? "Member" : item.authorName || "Guest";
  const image = hideIdentity ? null : item.authorImage;
  const tag = item.isPinned ? "pinned" : item.isFeatured ? "featured" : null;

  return (
    <article className="relative flex items-start gap-3 py-[11px]">
      <Link href={href} aria-label={item.title} className="absolute inset-0 -mx-2 rounded-lg focus-visible:outline-2 focus-visible:outline-ring" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {tag ? <Tag kind={tag} /> : null}
        <h3 className={cn("m-0 text-[15px] font-medium leading-5 [overflow-wrap:anywhere]", notion.text)}>{item.title}</h3>
        <div className={cn("flex min-w-0 items-center gap-1.5 text-[13px] leading-4", notion.label)}>
          <Avatar name={name} image={image} seed={item.authorId || item.id} />
          <span className="min-w-0 truncate">{name}</span>
          <Dot />
          <StatusIcon status={status} className="size-[13px] shrink-0" />
          <span className="shrink-0">{portalStatusLabel(status)}</span>
          {item.commentCount > 0 ? (
            <>
              <Dot />
              <CommentsIcon aria-hidden className="size-[13px] shrink-0 text-[#529CCA]" />
              <span className={cn("shrink-0 tabular-nums", notion.faint)}>
                {item.commentCount}
                <span className="sr-only"> comments</span>
              </span>
            </>
          ) : null}
        </div>
      </div>
      <div className="relative z-10 shrink-0">
        <UpvoteButton
          postId={item.id}
          upvotes={item.upvotes}
          hasVoted={item.hasVoted}
          orientation="vertical"
          className="h-[46px] w-11 rounded-[10px] font-semibold"
          onChange={(next) => onVoteChange?.(item.id, next.upvotes, next.hasVoted)}
        />
      </div>
    </article>
  );
}

/** Where the extra pages of this exact list are kept, so going back to it finds them again. */
function memoryKey(path: string, query: string) {
  return `portal-ideas:${path}?${query}`;
}

/**
 * The feedback list on a phone: search and one Filter button that opens a bottom sheet (as on
 * the roadmap), the count and sort, and rows that load more as you reach the end.
 */
export function MobileIdeaList({
  workspaceSlug,
  items,
  totalCount,
  page,
  pageSize,
  boards,
  fixedBoard,
  linkPrefix,
  onVoteChange,
}: {
  workspaceSlug: string;
  items: RequestItemData[];
  totalCount: number;
  page: number;
  pageSize: number;
  boards: Board[];
  /** The board in the address (`/board/x`), which the filter moves between. */
  fixedBoard?: string;
  linkPrefix: string;
  onVoteChange?: (id: string, upvotes: number, hasVoted: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const search = useSearchParams();
  const query = search.toString();

  const order: Order = (["newest", "oldest"].includes(String(search.get("order"))) ? search.get("order") : "likes") as Order;
  const statuses = parseRoadmapStatusFilter(search.get("status"));
  const filter: Filter = statuses.length === 1 ? (statuses[0] as Filter) : "all";
  const board = fixedBoard || search.get("board") || "all";
  const searchQuery = search.get("search") || "";

  // ---- Search opens as its own full page (MobileSearchSheet); a search that finds nothing can
  // become a new idea with that title.
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [shareTitle, setShareTitle] = React.useState<string | null>(null);

  const go = React.useCallback(
    (changes: { board?: string; order?: Order; status?: Filter; search?: string }) => {
      const nextBoard = changes.board ?? board;
      const params = new URLSearchParams();
      const nextOrder = changes.order ?? order;
      const nextStatus = changes.status ?? filter;
      const nextSearch = (changes.search ?? searchQuery).trim();
      if (nextOrder !== "likes") params.set("order", nextOrder);
      // `?status=` carries a list, as the sidebar's links do.
      if (nextStatus !== "all") params.set("status", encodeArray([nextStatus]));
      if (nextSearch) params.set("search", nextSearch);
      // On a board's own page, a board is a page; elsewhere it's `?board=`.
      let base = "/";
      if (fixedBoard) {
        base = nextBoard === "all" ? "/" : `/board/${nextBoard}`;
      } else if (nextBoard !== "all") {
        params.set("board", nextBoard);
      }
      const qs = params.toString();
      router.replace(`${base}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [board, filter, fixedBoard, order, router, searchQuery],
  );

  // ---- More pages, as the end comes into view.
  const key = memoryKey(pathname, query);
  const [more, setMore] = React.useState<RequestItemData[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  // The server ran out before the count said it would (ideas removed meanwhile).
  const [ended, setEnded] = React.useState(false);
  const loadingRef = React.useRef(false);

  // A new list (another filter, or fresh data) starts from its first page, or from what was
  // loaded before when coming back to it.
  React.useLayoutEffect(() => {
    let kept: RequestItemData[] = [];
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) kept = JSON.parse(raw) as RequestItemData[];
    } catch {
      kept = [];
    }
    setMore(Array.isArray(kept) ? kept : []);
    setFailed(false);
    setEnded(false);
  }, [key, items]);

  const seen = React.useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const extra = React.useMemo(() => more.filter((i) => !seen.has(i.id)), [more, seen]);
  const shown = items.length + extra.length;
  const offset = (page - 1) * pageSize;
  const hasMore = !ended && offset + shown < totalCount;

  const loadMore = React.useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const nextPage = page + Math.ceil(shown / pageSize);
      const next = await loadPortalIdeas({
        workspaceSlug,
        page: nextPage,
        board: board === "all" ? undefined : board,
        order,
        search: searchQuery || undefined,
        status: search.get("status") || undefined,
      });
      setMore((current) => {
        const have = new Set(current.map((i) => i.id));
        const merged = [...current, ...next.filter((i) => !have.has(i.id))];
        try {
          window.sessionStorage.setItem(key, JSON.stringify(merged));
        } catch {
          // Storage full or blocked: the list still works, it just won't be kept.
        }
        return merged;
      });
      if (next.length === 0) setEnded(true);
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [board, hasMore, key, order, page, pageSize, search, searchQuery, shown, workspaceSlug]);

  const sentinel = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || failed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, failed, loadMore]);

  // ---- The filter sheet.
  const data = usePortalData();
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const statusTotal = Object.values(data.statusCounts).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const counts = Object.fromEntries(
    FILTERS.map(({ value }) => [value, value === "all" ? statusTotal : (data.statusCounts[value as keyof typeof data.statusCounts] ?? 0)]),
  ) as Record<Filter, number>;
  const boardOptions = boards.map((b, i) => ({ value: b.slug, label: b.name, dot: boardDotClass(i) }));
  const boardCounts = Object.fromEntries(boards.map((b) => [b.slug, b.postCount ?? 0]));
  const activeFilters = (filter !== "all" ? 1 : 0) + (board !== "all" ? 1 : 0);
  const identityHidden = (slug?: string | null) => boards.find((b) => b.slug === slug)?.hidePublicMemberIdentity ?? false;
  const sortLabel = SORTS.find((s) => s.value === order)?.label ?? "Most voted";

  return (
    <div className={cn("flex flex-col", notion.font)}>
      <div className="flex items-center gap-2 pb-2.5">
        <div className="relative flex h-[34px] min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-haspopup="dialog"
            aria-label={searchQuery ? `Search ideas, now showing “${searchQuery}”` : "Search ideas"}
            className={cn(
              "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg bg-[#F1F1EF] px-2.5 text-left text-[15px] leading-5 dark:bg-white/[0.055]",
              "focus-visible:outline-2 focus-visible:outline-ring",
              searchQuery && "pr-9",
            )}
          >
            <SearchIcon aria-hidden className={cn("size-3.5 shrink-0", notion.icon)} />
            <span className={cn("min-w-0 truncate", searchQuery ? notion.text : "text-[#9B9A97] dark:text-[#7F7F7F]")}>
              {searchQuery || `Search ${totalCount.toLocaleString("en-US")} ${totalCount === 1 ? "idea" : "ideas"}`}
            </span>
          </button>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => go({ search: "" })}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-[18px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#B4B4B0] text-white focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/30"
            >
              <svg aria-hidden viewBox="0 0 10 10" className="size-2">
                <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className={cn(
            "flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#F1F1EF] px-3 text-[15px] leading-5 font-medium dark:bg-white/[0.055]",
            "focus-visible:outline-2 focus-visible:outline-ring",
            notion.text,
          )}
        >
          <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3.5", notion.icon)}>
            <path d="M2 4h12M4.5 8h7M7 12h2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Filter
          {activeFilters > 0 ? (
            <span className="flex size-[18px] items-center justify-center rounded-full bg-[#2383E2] text-[11px] font-semibold leading-none text-white">
              {activeFilters}
              <span className="sr-only"> on</span>
            </span>
          ) : null}
        </button>
      </div>

      {/* The count and sort, as a grey band like the roadmap's months. */}
      <div className="-mx-3 flex h-7 items-center justify-between bg-[#F9F9F8] px-3 text-[13px] leading-4 dark:bg-white/[0.03] sm:-mx-4 sm:px-4">
        <span className={cn("tabular-nums", notion.faint)}>
          {totalCount.toLocaleString("en-US")} {totalCount === 1 ? "idea" : "ideas"}
        </span>
        <span className={notion.label}>{sortLabel}</span>
      </div>

      <div className="flex flex-col pt-1.5">
        {[...items, ...extra].map((item) => (
          <MobileIdeaRow
            key={item.id}
            item={item}
            href={`${linkPrefix}/${item.slug}`}
            hideIdentity={identityHidden(item.boardSlug)}
            onVoteChange={onVoteChange}
          />
        ))}
      </div>

      {hasMore ? (
        <div ref={sentinel} className={cn("flex items-center justify-center gap-2 py-4 text-[13px] leading-4", notion.faint)}>
          {failed ? (
            <button type="button" onClick={() => { setFailed(false); void loadMore(); }} className="cursor-pointer underline-offset-2 hover:underline">
              Couldn&apos;t load more. Try again
            </button>
          ) : (
            <>
              <LoaderIcon aria-hidden className={cn("size-3.5", loading ? "animate-spin" : "opacity-60")} />
              Loading more ideas
            </>
          )}
        </div>
      ) : null}

      <RoadmapFilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        filters={FILTERS}
        filter={filter}
        onFilter={(value) => go({ status: value })}
        counts={counts}
        boards={boardOptions}
        board={board}
        onBoard={(value) => go({ board: value })}
        boardCounts={boardCounts}
        sorts={SORTS}
        sort={order}
        onSort={(value) => go({ order: value })}
        canReset={filter !== "all" || board !== "all" || order !== "likes"}
        onReset={() => go({ status: "all", board: "all", order: "likes" })}
      />

      <MobileSearchSheet
        open={searchOpen}
        onOpenChange={setSearchOpen}
        workspaceSlug={workspaceSlug}
        initialQuery={searchQuery}
        status={filter === "all" ? null : filter}
        statusCounts={data.statusCounts}
        totalCount={statusTotal || totalCount}
        linkPrefix={linkPrefix}
        onSubmit={(value, status) => go({ search: value, status: status ?? "all" })}
        onBrowse={(status) => go({ status, search: "" })}
        onShare={setShareTitle}
        onVoteChange={onVoteChange}
      />
      <CreatePostModal
        open={shareTitle !== null}
        onOpenChange={(open) => {
          if (!open) setShareTitle(null);
        }}
        workspaceSlug={data.subdomain}
        boardSlug={fixedBoard || (board !== "all" ? board : data.subdomain)}
        initialTitle={shareTitle ?? undefined}
      />
    </div>
  );
}
