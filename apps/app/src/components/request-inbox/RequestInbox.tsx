"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { buildTopNav, requestsBase } from "@/config/nav";
import {
  AnnounceIcon,
  ArchiveIcon,
  CloseSideLeftIcon,
  CollectIcon,
  HalfCircleIcon,
  InboxTrayIcon,
  PieCircleIcon,
  PlusCircleIcon,
  SearchIcon,
} from "@/components/global/icons";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { SidebarBadge } from "@/components/sidebar/badge";
import { BarTip } from "@/components/requests/page/RequestBar";
import { notion, rowButtonClass } from "@/components/requests/page/notion";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { PANEL_ID, useInboxDoor } from "@/components/notifications/Inbox";
import { REQUEST_PEEK_PARAM, canPeek } from "@/hooks/useRequestPeek";
import {
  sidebarActionRowClassName,
  sidebarChipActiveClassName,
  sidebarChipClassName,
  sidebarHeaderActionClassName,
  sidebarLeadSlotClassName,
  sidebarRailRowClassName,
  sidebarRowClassName,
  sidebarRowIconClassName,
  sidebarSectionLabelClassName,
} from "@/components/sidebar/styles";
import {
  inboxCount,
  needsYouCount,
  useRequestInbox,
  type InboxRequest,
  type RequestInbox,
} from "./query";
import { PeekTip } from "@/components/requests/page/PeekTip";

/** Each kind of row keeps its icon and colour, so the list reads at a glance without words. */
const KINDS = {
  reply: {
    Icon: CollectIcon,
    tone: "text-[#6A72E6] dark:text-[#8B93F5]",
    label: "Waiting on a reply",
  },
  review: {
    Icon: HalfCircleIcon,
    tone: "text-[#2E9CB3] dark:text-[#4FB6C9]",
    label: "In review",
  },
  fresh: {
    Icon: PlusCircleIcon,
    tone: "text-[#3F84E5] dark:text-[#5E9EF0]",
    label: "New",
  },
  announce: {
    Icon: AnnounceIcon,
    tone: "text-[#3C9A66] dark:text-[#5BB884]",
    label: "Ready to announce",
  },
  building: {
    Icon: PieCircleIcon,
    tone: "text-[#C9872A] dark:text-[#E0A44A]",
    label: "Building",
  },
} as const;

type Kind = keyof typeof KINDS;

function formatCount(value: number) {
  return value > 999 ? "999+" : value.toLocaleString();
}

/** "2m", "3h", "5d", "2w", then the date. */
function shortAgo(value: string | Date) {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "";
  const minutes = Math.floor((Date.now() - time) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  if (days < 35) return `${Math.floor(days / 7)}w`;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(new Date(time));
}

/** The sidebar row that opens the inbox. Its count is everything waiting on the team. */
export function RequestInboxRow({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
  const { door, setDoor, workspaceSlug } = useInboxDoor();
  const { data } = useRequestInbox(workspaceSlug);
  const count = data ? inboxCount(data) : 0;
  const open = door === "requests";
  return (
    <ActionTooltip label="Inbox" side="right" off={!collapsed}>
      <button
        type="button"
        suppressHydrationWarning
        aria-label={count > 0 ? `Inbox, ${count} waiting` : "Inbox"}
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        onClick={() => setDoor(open ? null : "requests")}
        className={cn(
          sidebarActionRowClassName,
          collapsed && sidebarRailRowClassName,
          open && sidebarChipActiveClassName,
        )}
      >
        <InboxTrayIcon aria-hidden className={sidebarRowIconClassName} />
        {!collapsed ? (
          <span className="min-w-0 flex-1 truncate">Inbox</span>
        ) : null}
        {count > 0 ? (
          collapsed ? (
            <span
              aria-hidden
              className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-muted-foreground/70"
            />
          ) : (
            <span
              aria-hidden
              className="ml-auto shrink-0 text-xs font-medium tabular-nums text-muted-foreground/70"
            >
              {formatCount(count)}
            </span>
          )
        ) : null}
      </button>
    </ActionTooltip>
  );
}

/** The phone menu's Inbox row: closes the menu and opens the inbox over the page. */
export function RequestInboxMenuRow({
  onOpen,
  className,
}: {
  onOpen?: () => void;
  className?: string;
}) {
  const { setDoor, workspaceSlug } = useInboxDoor();
  const { data } = useRequestInbox(workspaceSlug);
  const count = data ? inboxCount(data) : 0;
  return (
    <button
      type="button"
      suppressHydrationWarning
      aria-label={count > 0 ? `Inbox, ${count} waiting` : "Inbox"}
      onClick={() => {
        onOpen?.();
        setDoor("requests");
      }}
      className={cn(
        sidebarRowClassName,
        "cursor-pointer border-0 bg-transparent text-left text-foreground",
        className,
      )}
    >
      <span className={sidebarLeadSlotClassName}>
        <InboxTrayIcon
          aria-hidden
          className="size-5 text-neutral-600 dark:text-neutral-300"
        />
      </span>
      <span className="relative z-[1] min-w-0 flex-1 truncate">Inbox</span>
      {count > 0 ? (
        <SidebarBadge
          className="relative z-[1] ml-auto shrink-0"
          innerClassName="font-medium text-muted-foreground/70"
          fixedWidth={count < 10}
        >
          {formatCount(count)}
        </SidebarBadge>
      ) : null}
    </button>
  );
}

type Row = { kind: Kind; item: InboxRequest; meta?: string | null };

type Section = {
  label: string;
  total: number;
  rows: Row[];
  /** Still more of these than the rows shown: a link to them all. */
  more?: { label: string; href: string };
};

function buildSections(
  inbox: RequestInbox,
  links: Record<string, string>,
): Section[] {
  const replied = new Set(inbox.reply.items.map((item) => item.id));
  const reviews = inbox.review.items.filter((item) => !replied.has(item.id));
  const votes = (item: InboxRequest) =>
    item.upvotes > 0
      ? `${item.upvotes.toLocaleString()} ${item.upvotes === 1 ? "vote" : "votes"}`
      : null;
  const more = (shown: number, total: number, label: string, href?: string) =>
    href && total > shown
      ? { label: `All ${total.toLocaleString()} ${label}`, href }
      : undefined;
  return [
    {
      label: "Needs you",
      total: needsYouCount(inbox),
      rows: [
        ...inbox.reply.items.map((item) => ({
          kind: "reply" as const,
          item,
          meta: item.by,
        })),
        ...reviews.map((item) => ({ kind: "review" as const, item })),
      ],
      more: more(
        inbox.review.items.length,
        inbox.review.total,
        "in review",
        links.review,
      ),
    },
    {
      label: "Ready to announce",
      total: inbox.announce.total,
      rows: inbox.announce.items.map((item) => ({
        kind: "announce" as const,
        item,
        meta:
          item.upvotes > 0
            ? `${item.upvotes.toLocaleString()} ${item.upvotes === 1 ? "voter" : "voters"}`
            : null,
      })),
      // The full list holds every completed request, announced or not, so it isn't counted.
      more:
        links.completed && inbox.announce.total > inbox.announce.items.length
          ? { label: "See all completed", href: links.completed }
          : undefined,
    },
    {
      label: "Building",
      total: inbox.building.total,
      rows: inbox.building.items.map((item) => ({
        kind: "building" as const,
        item,
        meta: votes(item),
      })),
      more: more(
        inbox.building.items.length,
        inbox.building.total,
        "in progress",
        links.progress,
      ),
    },
  ];
}

/** The panel the Inbox row opens: only what needs the team, a few rows per section. */
export function RequestInboxBody() {
  const { setDoor, workspaceSlug } = useInboxDoor();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  const { data, isPending } = useRequestInbox(workspaceSlug);
  const [filter, setFilter] = React.useState("");
  const close = React.useCallback(() => setDoor(null), [setDoor]);
  const router = useRouter();
  // On phones the inbox covers the page, so it steps aside for wherever a row goes.
  const leave = React.useCallback(() => {
    if (!window.matchMedia("(min-width: 64rem)").matches) setDoor(null);
  }, [setDoor]);
  // Without room for the peek (a phone, or pages set to open full page), a row opens the page.
  const openRequest = (event: React.MouseEvent, slug: string) => {
    leave();
    if (canPeek()) return;
    event.preventDefault();
    router.push(`${requestsBase(workspaceSlug)}/${slug}`);
  };

  const links = React.useMemo(() => {
    const byLabel = Object.fromEntries(
      buildTopNav(workspaceSlug).map((item) => [
        item.label.toLowerCase(),
        item.href,
      ]),
    );
    return byLabel as Record<string, string>;
  }, [workspaceSlug]);

  // On the request list, the peek opens over it as it is; anywhere else, over every request.
  const onList = pathname === requestsBase(workspaceSlug);
  const openSlug = onList ? searchParams.get(REQUEST_PEEK_PARAM) : null;
  const peekHref = (slug: string) => {
    const params = new URLSearchParams(onList ? searchParams.toString() : "");
    params.set(REQUEST_PEEK_PARAM, slug);
    return `${requestsBase(workspaceSlug)}?${params.toString()}`;
  };

  const sections = React.useMemo(
    () => (data ? buildSections(data, links) : []),
    [data, links],
  );
  const query = filter.trim().toLowerCase();
  const shown = query
    ? sections
        .map((section) => ({
          ...section,
          rows: section.rows.filter((row) =>
            row.item.title.toLowerCase().includes(query),
          ),
          more: undefined,
        }))
        .filter((section) => section.rows.length > 0)
    : sections.filter(
        (section) =>
          section.rows.length > 0 ||
          (section.label === "Needs you" && (data?.fresh ?? 0) > 0),
      );
  const total = data ? inboxCount(data) : 0;

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-0.5 px-3">
        <h2 className="m-0 min-w-0 flex-1 truncate pl-2.5 text-sm font-semibold text-foreground">
          Inbox
        </h2>
        <BarTip label="Close" shortcut="Esc">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={cn(sidebarHeaderActionClassName, "cursor-pointer")}
          >
            <CloseSideLeftIcon className="size-[18px]" />
          </button>
        </BarTip>
      </div>

      <div className="shrink-0 px-3 pb-1">
        <label className="flex h-8 items-center gap-2 rounded-lg bg-black/[0.035] px-2.5 dark:bg-white/[0.045]">
          <SearchIcon
            aria-hidden
            className={cn("size-4 shrink-0", notion.icon)}
          />
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={
              total > 0
                ? `Filter ${formatCount(total)} requests`
                : "Filter requests"
            }
            aria-label="Filter the inbox"
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-foreground max-lg:text-base outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 scrollbar-hide">
        {isPending ? (
          <p className={cn("m-0 px-2.5 py-2 text-sm", notion.faint)}>
            Loading…
          </p>
        ) : !data || shown.length === 0 ? (
          <Empty filtered={Boolean(query) && total > 0} />
        ) : (
          shown.map((section) => (
            <section
              key={section.label}
              aria-label={section.label}
              className="pt-2"
            >
              <h3
                className={cn(sidebarSectionLabelClassName, "m-0 min-h-[30px]")}
              >
                <span className="min-w-0 flex-1 truncate">{section.label}</span>
                <span className="shrink-0 tabular-nums">
                  {formatCount(section.total)}
                </span>
              </h3>
              <ul className="m-0 flex list-none flex-col gap-px p-0">
                {section.rows.map((row) => (
                  <InboxLine
                    key={`${row.kind}-${row.item.id}`}
                    row={row}
                    href={peekHref(row.item.slug)}
                    onOpen={(event) => openRequest(event, row.item.slug)}
                    active={openSlug === row.item.slug}
                  />
                ))}
                {section.label === "Needs you" && !query && data.fresh > 0 ? (
                  <li>
                    <Link
                      href={links.pending ?? requestsBase(workspaceSlug)}
                      onClick={leave}
                      className={lineClassName}
                    >
                      <PlusCircleIcon
                        aria-hidden
                        className={cn("size-4 shrink-0", KINDS.fresh.tone)}
                      />
                      <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                        {data.fresh.toLocaleString()} new{" "}
                        {data.fresh === 1 ? "request" : "requests"}
                        <span className={cn("font-medium", notion.faint)}>
                          {" "}
                          · this week
                        </span>
                      </span>
                    </Link>
                  </li>
                ) : null}
                {section.more ? (
                  <li>
                    <Link
                      href={section.more.href}
                      onClick={leave}
                      className={cn(lineClassName, notion.label)}
                    >
                      <span aria-hidden className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">
                        {section.more.label}
                      </span>
                    </Link>
                  </li>
                ) : null}
              </ul>
            </section>
          ))
        )}
      </div>

      {/* Same padding and row as the sidebar's bottom block, so the last rows line up. */}
      <div className="shrink-0 px-3 pb-2.5 pt-1">
        <ActionTooltip label="Completed requests" side="top">
          <Link
            href={links.completed ?? requestsBase(workspaceSlug)}
            onClick={leave}
            className={sidebarActionRowClassName}
          >
            <ArchiveIcon aria-hidden className={sidebarRowIconClassName} />
            <span className="min-w-0 flex-1 truncate">Settled</span>
            {data ? (
              <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground/70">
                {data.settled.toLocaleString()}
              </span>
            ) : null}
          </Link>
        </ActionTooltip>
      </div>
    </>
  );
}

const lineClassName = cn(
  sidebarRowClassName,
  sidebarChipClassName,
  "text-foreground no-underline",
  // Big enough to tap on phones, where the inbox fills the screen.
  "max-lg:h-11 max-lg:gap-3 max-lg:text-[15px] max-lg:[&>svg]:size-[18px]",
);

function InboxLine({
  row,
  href,
  onOpen,
  active,
}: {
  row: Row;
  /** The row, and its OPEN chip, open the request in the side peek. */
  href: string;
  /** Opens the full page instead where there is no peek. */
  onOpen: (event: React.MouseEvent) => void;
  active: boolean;
}) {
  const { Icon, tone, label } = KINDS[row.kind];
  const strong = row.kind === "reply";
  return (
    <li className="group/line relative">
      <Link
        href={href}
        onClick={onOpen}
        title={`${label}: ${row.item.title}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          lineClassName,
          "group-hover/line:bg-black/[0.04] dark:group-hover/line:bg-white/[0.05]",
          active && sidebarChipActiveClassName,
        )}
      >
        <Icon aria-label={label} className={cn("size-4 shrink-0", tone)} />
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            strong ? "font-semibold" : "font-medium text-foreground/85",
          )}
        >
          {row.item.title}
        </span>
        {row.meta ? (
          <span
            className={cn(
              "max-w-[96px] shrink-0 truncate text-xs transition-opacity group-focus-within/line:opacity-0 group-hover/line:opacity-0",
              notion.label,
            )}
          >
            {row.meta}
          </span>
        ) : null}
        <span
          className={cn(
            "w-7 shrink-0 text-right text-xs tabular-nums transition-opacity group-focus-within/line:opacity-0 group-hover/line:opacity-0",
            notion.faint,
          )}
        >
          {shortAgo(row.item.at)}
        </span>
      </Link>
      {/* The request list's OPEN chip: it opens the side peek, as the row does. */}
      <PeekTip>
        <Link
          href={href}
          onClick={onOpen}
          tabIndex={-1}
          aria-hidden
          className={cn(
            rowButtonClass,
            "absolute right-1.5 top-1/2 ml-0 -translate-y-1/2 group-hover/line:flex max-lg:hidden!",
            notion.label,
          )}
        >
          <SidePeekIcon className="size-3" />
          OPEN
        </Link>
      </PeekTip>
    </li>
  );
}

function Empty({ filtered }: { filtered: boolean }) {
  const [title, body] = filtered
    ? ["Nothing matches", "Try another word, or clear the filter."]
    : [
        "Nothing needs you",
        "New requests, replies and finished work to announce show up here.",
      ];
  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-1.5 px-8 text-center">
      <span className="mb-2 flex size-12 items-center justify-center rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
        <InboxTrayIcon aria-hidden className={cn("size-6", notion.icon)} />
      </span>
      <p className={cn("m-0 text-[15px] font-semibold", notion.text)}>
        {title}
      </p>
      <p className={cn("m-0 max-w-[280px] text-sm leading-5", notion.label)}>
        {body}
      </p>
    </div>
  );
}
