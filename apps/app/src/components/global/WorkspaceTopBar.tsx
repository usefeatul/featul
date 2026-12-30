"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@featul/ui/components/dropdown-menu";
import { Skeleton } from "@featul/ui/components/skeleton";
import { cn } from "@featul/ui/lib/utils";
import {
  BookIcon,
  ChangelogIcon,
  CrumbSeparatorIcon,
  HistoryBackIcon,
  HistoryForwardIcon,
  Copy,
  ExternalLink,
  RequestsIcon,
  MemberIcon,
  MoreHorizontal,
  RoadmapIcon,
  SettingIcon,
} from "@/components/global/icons";
import UserDropdown from "@/components/account/UserDropdown";
import StatusIcon from "@/components/requests/StatusIcon";
import WorkspaceNotificationsAction from "@/components/global/WorkspaceNotificationsAction";
import type { DeviceAccount, UserIdentity } from "@/components/account/types";
import { buildTopNav, getSlugFromPath, workspaceBase } from "@/config/nav";
import { getSectionMeta } from "@/config/sections";
import { useCurrentBreadcrumbPage, type BreadcrumbPage } from "@/lib/breadcrumb/store";
import { normalizeRoadmapStatus, statusLabel } from "@/lib/roadmap";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";

/**
 * `status` puts that roadmap status's icon beside the crumb. `loading` holds the
 * crumb's place with a skeleton until the open record names it.
 */
type Crumb = { label: string; href?: string; status?: string; loading?: "status" | "title" };

type Trail = {
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  crumbs: Crumb[];
};

// Behind a black or white icon, so the tint carries the section's colour.
const TONES = {
  blue: "bg-blue-500/35 dark:bg-blue-500/45",
  grey: "bg-black/[0.13] dark:bg-white/[0.18]",
  purple: "bg-violet-500/35 dark:bg-violet-500/45",
  amber: "bg-amber-400/60 dark:bg-amber-500/45",
  green: "bg-emerald-500/40 dark:bg-emerald-500/45",
  red: "bg-rose-500/35 dark:bg-rose-500/45",
};

const STATUS_TONES: Record<string, string> = {
  pending: "bg-[#CECA8C] dark:bg-[#8C8A36]/55",
  review: "bg-[#A8C8F9] dark:bg-[#4A86F0]/50",
  planned: "bg-[#DCDCDE] dark:bg-white/[0.18]",
  progress: "bg-[#F4C778] dark:bg-[#C39116]/55",
  completed: "bg-[#B2D4A6] dark:bg-[#4CAD3A]/50",
  closed: "bg-[#F1BDBA] dark:bg-[#CF5450]/50",
};

const HELP_PAGES: Record<string, string> = {
  suggestions: "Suggestions",
  feedback: "Feedback",
  "search-gaps": "Search gaps",
  "broken-links": "Broken links",
  analytics: "Analytics",
};

/** Where the current page sits, read from the path, its filters and the open record. */
function resolveTrail(
  slug: string,
  rest: string[],
  searchParams: URLSearchParams,
  page: BreadcrumbPage | null,
): Trail {
  const base = workspaceBase(slug);
  const [section, child, action] = rest;
  const statusCrumb = (status: string): Crumb => ({
    label: statusLabel(status),
    status,
    href: buildTopNav(slug).find((item) => item.label.toLowerCase() === status)?.href,
  });

  if (!section || section === "requests") {
    const requests: Crumb = { label: "Requests", href: base };
    if (section === "requests" && child) {
      const crumbs = [requests];
      if (page) {
        crumbs.push(statusCrumb(normalizeRoadmapStatus(page.status)), { label: page.label });
      } else {
        crumbs.push({ label: "", loading: "status" }, { label: "", loading: "title" });
      }
      return { icon: RequestsIcon, tone: TONES.blue, crumbs };
    }
    const filters = parseRequestFiltersFromSearchParams(searchParams);
    const others = filters.board.length + filters.tag.length + filters.author.length;
    const status = !others && !filters.search && filters.status.length === 1 ? filters.status[0]! : null;
    const filtered = others > 0 || Boolean(filters.search) || filters.status.length > 0;
    return {
      icon: RequestsIcon,
      tone: (status && STATUS_TONES[status]) || TONES.blue,
      crumbs: [requests, status ? { label: statusLabel(status), status } : { label: filtered ? "Filtered" : "All open" }],
    };
  }

  if (section === "settings") {
    return {
      icon: SettingIcon,
      tone: TONES.grey,
      crumbs: [
        { label: "Settings", href: `${base}/settings/branding` },
        { label: getSectionMeta(child || "branding").label },
      ],
    };
  }

  if (section === "help") {
    const root: Crumb = { label: "Help Center", href: `${base}/help` };
    const current =
      !child
        ? "Articles"
        : child === "new"
          ? (page?.label ?? "New article")
          : (HELP_PAGES[child] ?? page?.label ?? "Edit article");
    return { icon: BookIcon, tone: TONES.red, crumbs: [root, { label: current }] };
  }

  const workspace: Crumb = { label: "Workspace" };
  if (section === "roadmap") {
    return { icon: RoadmapIcon, tone: TONES.purple, crumbs: [workspace, { label: "Roadmap" }] };
  }
  if (section === "changelog") {
    const crumbs = [workspace, { label: "Changelog", href: child ? `${base}/changelog` : undefined }];
    if (child) crumbs.push({ label: page?.label ?? (child === "new" ? "New entry" : action === "edit" ? "Edit entry" : "Entry"), href: undefined });
    return { icon: ChangelogIcon, tone: TONES.green, crumbs };
  }
  if (section === "members") {
    const crumbs = [workspace, { label: "Members", href: child ? `${base}/members` : undefined }];
    if (child) crumbs.push(page ? { label: page.label } : { label: "", loading: "title" });
    return { icon: MemberIcon, tone: TONES.blue, crumbs };
  }
  return { icon: RequestsIcon, tone: TONES.grey, crumbs: [workspace, { label: statusLabel(section) }] };
}

type BrowserNavigation = EventTarget & { canGoBack: boolean; canGoForward: boolean };

/** Whether the browser can step back or forward. Assumes it can where it can't say. */
function useHistoryEdges() {
  const [edges, setEdges] = React.useState({ back: true, forward: true });
  React.useEffect(() => {
    const navigation = (window as unknown as { navigation?: BrowserNavigation }).navigation;
    if (!navigation) return;
    // Next rewrites the address while React is committing, where state can't be set.
    const read = () => queueMicrotask(() => setEdges({ back: navigation.canGoBack, forward: navigation.canGoForward }));
    read();
    navigation.addEventListener("currententrychange", read);
    return () => navigation.removeEventListener("currententrychange", read);
  }, []);
  return edges;
}

const arrowClass =
  "flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-foreground/80 transition-colors hover:bg-black/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:text-muted-foreground/50 dark:hover:bg-white/[0.07]";

export default function WorkspaceTopBar({
  boardUrl,
  initialUser,
  initialDeviceAccounts,
}: {
  boardUrl: string;
  initialUser?: UserIdentity;
  initialDeviceAccounts?: DeviceAccount[];
}) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const router = useRouter();
  const page = useCurrentBreadcrumbPage();
  const edges = useHistoryEdges();
  const slug = getSlugFromPath(pathname);
  const trail = resolveTrail(slug, pathname.split("/").filter(Boolean).slice(2), searchParams, page);
  const Icon = trail.icon;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <div className="hidden h-11 shrink-0 items-center gap-3.5 px-[18px] lg:flex">
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" className={arrowClass} onClick={() => router.back()} disabled={!edges.back} aria-label="Back">
          <HistoryBackIcon className="size-4" />
        </button>
        <button type="button" className={arrowClass} onClick={() => router.forward()} disabled={!edges.forward} aria-label="Forward">
          <HistoryForwardIcon className="size-4" />
        </button>
      </div>
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-[9px]">
        <span aria-hidden className={cn("flex size-6 shrink-0 items-center justify-center rounded-[8px] text-black dark:text-white", trail.tone)}>
          <Icon className="size-3.5" />
        </span>
        <ol className="flex min-w-0 items-center gap-3.5 text-sm font-medium">
          {trail.crumbs.map((crumb, index) => {
            const last = index === trail.crumbs.length - 1;
            return (
              <li key={`${index}-${crumb.label}`} className={cn("flex items-center gap-[9px]", last ? "min-w-0" : "shrink-0")}>
                {index > 0 ? <CrumbSeparatorIcon aria-hidden className="size-3 shrink-0 text-muted-foreground" /> : null}
                {crumb.loading ? (
                  <span aria-hidden className="flex items-center gap-[9px]">
                    {crumb.loading === "status" ? <Skeleton className="size-4 shrink-0 rounded-full" /> : null}
                    <Skeleton className={cn("h-3.5 rounded-[5px]", crumb.loading === "status" ? "w-16" : "w-40")} />
                  </span>
                ) : crumb.status ? (
                  <span aria-hidden className="flex shrink-0">
                    <StatusIcon status={crumb.status} className="size-4" />
                  </span>
                ) : null}
                {crumb.loading ? null : crumb.href && !last ? (
                  <Link href={crumb.href} className="rounded-md transition-colors hover:text-primary">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate" aria-current={last ? "page" : undefined}>
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className={cn(arrowClass, "size-6 shrink-0")} aria-label="Page actions">
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-fit min-w-0! rounded-[14px]!">
            <DropdownMenuItem onSelect={copyLink} className="rounded-[8px]! flex cursor-pointer items-center gap-2">
              <Copy className="size-4" />
              Copy
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[8px]! flex cursor-pointer items-center gap-2">
              <a href={boardUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" />
                Open
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <WorkspaceNotificationsAction
          side="bottom"
          sideOffset={8}
          className="size-8 rounded-[10px]! border-0 bg-transparent p-0 shadow-none ring-0 before:hidden hover:bg-black/[0.05] dark:bg-transparent dark:hover:bg-white/[0.06]"
        />
        <UserDropdown
          className="w-auto"
          variant="avatar"
          initialUser={initialUser}
          initialDeviceAccounts={initialDeviceAccounts}
          collapsed
        />
      </div>
    </div>
  );
}
