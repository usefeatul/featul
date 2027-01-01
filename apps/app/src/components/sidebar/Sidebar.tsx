"use client";

import React, { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import {
  buildBottomNav,
  buildHelpNav,
  getSlugFromPath,
  isWorkspaceSettingsPath,
  requestsBase,
  workspaceBase,
} from "@/config/nav";
import {
  ArrowBackIcon,
  Bell,
  EditIcon as WorkspaceCreateIcon,
  HelpCircleIcon,
  RequestsIcon,
} from "@/components/global/icons";
import SearchAction from "@/components/requests/actions/SearchAction";
import RoadmapSearchAction from "@/components/roadmap/actions/RoadmapSearchAction";
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters";
import { SidebarChipContext } from "./appearance";

import type { HelpSettings } from "@featul/api/help/queries";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import SettingsNav from "@/components/settings/global/SettingsNav";
import { CreatePostModal } from "../post/CreatePostModal";
import type { DeviceAccount, UserIdentity } from "@/components/account/types";
import { useWorkspaceNav } from "@/hooks/useWorkspaceNav";
import { usePinnedNav } from "@/hooks/usePinnedNav";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import { useCreatePostHotkey } from "@/hooks/useCreatePostHotkey";
import { useSidebarShortcut } from "@/hooks/shortcut";
import WorkspaceSwitcher from "./WorkspaceSwitcher";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import Timezone from "./Timezone";
import Upgrade, { UpgradeRow } from "./upgrade";
import SidebarEdge from "./edge";
import { InboxPanel, InboxRoot, InboxTrigger } from "@/components/notifications/Inbox";
import { RequestInboxBody, RequestInboxRow } from "@/components/request-inbox/RequestInbox";
import UserDropdown from "@/components/account/UserDropdown";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import {
  sidebarActionRowClassName,
  sidebarChipActiveClassName,
  sidebarHeaderActionClassName,
  sidebarRailRowClassName,
  sidebarRowIconClassName,
} from "./styles";

const SIDEBAR_COLLAPSED_COOKIE = "featul_sidebar_collapsed";
const CLOSED_SECTIONS_COOKIE = "featul_sidebar_closed";

export default function Sidebar({
  className = "",
  initialCollapsed = false,
  initialPins,
  initialClosedSections,
  initialCounts,
  initialHelp,
  initialTimezone,
  initialServerNow,
  initialWorkspace,
  initialDomainInfo,
  initialWorkspaces,
  initialUser,
  initialDeviceAccounts,
}: {
  className?: string;
  initialCollapsed?: boolean;
  initialPins?: string[];
  initialClosedSections?: string[];
  initialCounts?: Record<string, number>;
  initialHelp?: HelpSettings;
  initialTimezone?: string | null;
  initialServerNow?: number;
  initialWorkspace:
    | {
        id: string;
        name: string;
        slug: string;
        logo?: string | null;
        plan?: "free" | "starter" | "professional" | null;
      }
    | undefined;
  initialDomainInfo?:
    { domain: { status: string; host?: string } | null } | undefined;
  initialWorkspaces:
    | {
        id: string;
        name: string;
        slug: string;
        logo?: string | null;
        plan?: "free" | "starter" | "professional" | null;
      }[]
    | undefined;
  initialUser: UserIdentity | undefined;
  initialDeviceAccounts?: DeviceAccount[] | undefined;
}) {
  const pathname = usePathname();
  const slug = getSlugFromPath(pathname);
  const isSettings = isWorkspaceSettingsPath(pathname);
  const reduceMotion = useReducedMotion();
  const navView = isSettings ? "settings" : "workspace";
  // Skip the enter animation on first paint so SSR markup isn't hidden.
  const navMounted = React.useRef(false);
  React.useEffect(() => {
    navMounted.current = true;
  }, []);
  const { primaryNav, middleNav, statusCounts } = useWorkspaceNav(
    slug,
    initialWorkspace || null,
    initialCounts,
    initialDomainInfo || null,
  );
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [closedSections, setClosedSections] = useState<string[]>(
    initialClosedSections ?? [],
  );
  const sectionProps = (title: string) => ({
    title,
    open: !closedSections.includes(title),
    onToggle: () => {
      const next = closedSections.includes(title)
        ? closedSections.filter((item) => item !== title)
        : [...closedSections, title];
      setClosedSections(next);
      document.cookie = `${CLOSED_SECTIONS_COOKIE}=${encodeURIComponent(next.join(","))}; Path=/; Max-Age=31536000; SameSite=Lax`;
    },
  });
  const openCreatePost = React.useCallback(() => setCreatePostOpen(true), []);
  useCreatePostHotkey({ onOpen: openCreatePost });
  const boardItem = middleNav.find((item) => item.label === "My Board");
  const workspaceNav = React.useMemo(
    () => middleNav.filter((item) => item.label !== "My Board"),
    [middleNav],
  );
  const help = useHelpSettings(slug, initialHelp);
  const helpNav = React.useMemo(
    () => (help.isVisible ? buildHelpNav(slug) : []),
    [help.isVisible, slug],
  );
  const pinnableNav = React.useMemo(
    () => [...primaryNav, ...workspaceNav, ...helpNav],
    [primaryNav, workspaceNav, helpNav],
  );
  const { pinnedItems, isPinned, togglePin } = usePinnedNav(
    slug,
    pinnableNav,
    initialPins,
  );
  const requestNav = primaryNav.filter((item) => !isPinned(item.label));
  const unpinnedWorkspaceNav = workspaceNav.filter(
    (item) => !isPinned(item.label),
  );

  const unpinnedHelpNav = helpNav.filter((item) => !isPinned(item.label));

  const setSidebarCollapsed = React.useCallback((next: boolean) => {
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COLLAPSED_COOKIE}=${String(next)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }, []);
  const toggleCollapsed = React.useCallback(
    () => setSidebarCollapsed(!collapsed),
    [collapsed, setSidebarCollapsed],
  );
  const revealNavigation = React.useCallback(
    () => setSidebarCollapsed(false),
    [setSidebarCollapsed],
  );
  useSidebarShortcut(toggleCollapsed);

  // Status rows differ only by their query, so work out which one is open from it.
  const searchParams = useSearchParams();
  const onRequestList =
    pathname === workspaceBase(slug) || pathname === requestsBase(slug);
  const openStatuses =
    pathname === requestsBase(slug)
      ? parseRequestFiltersFromSearchParams(searchParams).status
      : [];
  const openStatus = openStatuses.length === 1 ? openStatuses[0] : null;
  const isStatusActive = (label: string) =>
    openStatus === label.trim().toLowerCase();
  const isRoadmap = pathname.split("/")[3] === "roadmap";
  const Search = isRoadmap ? RoadmapSearchAction : SearchAction;

  return (
    <SidebarChipContext.Provider value>
    <InboxRoot workspaceSlug={slug}>
    <aside
      aria-label="Workspace sidebar"
      data-collapsed={collapsed ? "true" : "false"}
      className={cn(
        "relative hidden h-dvh shrink-0 bg-sidebar text-sidebar-foreground lg:flex",
        className,
      )}
    >
      <div
        id="workspace-navigation"
        className={cn(
          "flex h-full min-h-0 flex-col overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none",
          collapsed ? "w-[52px]" : "w-[256px]",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center gap-0.5",
            collapsed ? "flex-col px-1.5 pb-2 pt-2" : "h-12 px-3",
          )}
        >
          <WorkspaceSwitcher
            className={collapsed ? "" : "min-w-0 flex-1"}
            initialWorkspace={initialWorkspace}
            initialWorkspaces={initialWorkspaces}
            collapsed={collapsed}
          />
          <ActionTooltip label="Create post" side={collapsed ? "right" : "bottom"}>
            <button
              type="button"
              onClick={openCreatePost}
              aria-label="Create post"
              aria-haspopup="dialog"
              className={cn(sidebarHeaderActionClassName, "cursor-pointer text-foreground")}
            >
              <WorkspaceCreateIcon className="size-[18px]" />
            </button>
          </ActionTooltip>
        </div>
        <div className={cn("shrink-0", collapsed ? "space-y-2 px-1.5 pb-2" : "space-y-px px-3 pb-2")}>
          <Search
            row={!collapsed}
            compact={collapsed}
            className={
              collapsed
                ? "mx-auto flex size-9 rounded-[9px]! border-0 bg-transparent p-0 text-neutral-600 shadow-none ring-0 before:hidden dark:bg-transparent dark:text-neutral-300"
                : ""
            }
          />
          <ActionTooltip label="Notifications" side="right" off={!collapsed}>
            <InboxTrigger>
              {(unread, open) => (
                <button
                  type="button"
                  suppressHydrationWarning
                  aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                  className={cn(sidebarActionRowClassName, collapsed && sidebarRailRowClassName, open && sidebarChipActiveClassName)}
                >
                  <Bell aria-hidden className={sidebarRowIconClassName} />
                  {!collapsed ? <span className="min-w-0 flex-1 truncate">Notifications</span> : null}
                  {unread > 0 ? (
                    <span
                      aria-hidden
                      className={cn(
                        "flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-primary px-1 text-[11px] font-semibold leading-none text-primary-foreground",
                        collapsed && "absolute right-0.5 top-0.5 size-2 h-2 min-w-2 rounded-full p-0 text-[0px]",
                      )}
                    >
                      {unread > 99 ? "99+" : unread}
                    </span>
                  ) : null}
                </button>
              )}
            </InboxTrigger>
          </ActionTooltip>
          <RequestInboxRow collapsed={collapsed} />
        </div>
        <div
          className={cn(
            "shrink-0",
            collapsed ? "space-y-2 px-1.5 pb-1" : "space-y-1 px-3 pt-2.5 pb-2",
          )}
        >
          <SidebarItem
            item={{
              label: "All requests",
              href: workspaceBase(slug),
              icon: RequestsIcon,
              exact: true,
            }}
            pathname={pathname}
            collapsed={collapsed}
            mutedIcon
            indicator={false}
            active={onRequestList && !openStatus}
          />
          {boardItem ? (
            <SidebarItem
              item={boardItem}
              pathname={pathname}
              collapsed={collapsed}
              mutedIcon
            />
          ) : null}
        </div>
        <nav
          aria-label={
            isSettings ? "Workspace settings" : "Workspace navigation"
          }
          className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto scrollbar-hide"
        >
          <LayoutGroup id="desktop-sidebar-nav">
            {/* Enter-only swap: an exit-gated (mode="wait") presence can stall on
                back/forward navigation and leave the nav empty until reload. */}
            <motion.div
              key={navView}
              className="shrink-0"
              initial={
                !navMounted.current
                  ? false
                  : { opacity: 0, x: reduceMotion ? 0 : 6 }
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.12 }}
            >
              {isSettings ? (
                <>
                  <SidebarSection collapsed={collapsed}>
                    <SidebarItem
                      item={{
                        label: "Back",
                        href: workspaceBase(slug),
                        icon: ArrowBackIcon,
                        exact: true,
                      }}
                      pathname={pathname}
                      mutedIcon
                      indicator={false}
                      collapsed={collapsed}
                      onClick={revealNavigation}
                    />
                  </SidebarSection>
                  <SidebarSection collapsed={collapsed}>
                    <SettingsNav
                      collapsed={collapsed}
                      onLinkClick={revealNavigation}
                    />
                  </SidebarSection>
                </>
              ) : (
                <>
                  {pinnedItems.length > 0 ? (
                    <SidebarSection {...sectionProps("Pinned")} collapsed={collapsed}>
                      {pinnedItems.map((item) => {
                        const isRequest = primaryNav.includes(item);
                        return (
                          <SidebarItem
                            key={item.label}
                            item={item}
                            pathname={pathname}
                            collapsed={collapsed}
                            mutedIcon={!isRequest}
                            onClick={
                              item.external ? undefined : revealNavigation
                            }
                            count={
                              isRequest
                                ? statusCounts?.[
                                    item.label.trim().toLowerCase()
                                  ]
                                : undefined
                            }
                            pinned
                            active={
                              isRequest ? isStatusActive(item.label) : undefined
                            }
                            onTogglePin={togglePin}
                          />
                        );
                      })}
                    </SidebarSection>
                  ) : null}
                  {requestNav.length > 0 ? (
                    <SidebarSection {...sectionProps("Requests")} collapsed={collapsed}>
                      {requestNav.map((item) => (
                        <SidebarItem
                          key={item.label}
                          item={item}
                          pathname={pathname}
                          collapsed={collapsed}
                          onClick={revealNavigation}
                          count={
                            statusCounts?.[item.label.trim().toLowerCase()]
                          }
                          active={isStatusActive(item.label)}
                          onTogglePin={togglePin}
                        />
                      ))}
                    </SidebarSection>
                  ) : null}
                </>
              )}
            </motion.div>
            {!isSettings && unpinnedWorkspaceNav.length > 0 ? (
              <SidebarSection
                {...sectionProps("Workspace")}
                collapsed={collapsed}
                className="shrink-0"
              >
                {unpinnedWorkspaceNav.map((item) => (
                  <SidebarItem
                    key={item.label}
                    item={item}
                    pathname={pathname}
                    collapsed={collapsed}
                    mutedIcon
                    onClick={item.external ? undefined : revealNavigation}
                    onTogglePin={togglePin}
                  />
                ))}
              </SidebarSection>
            ) : null}
            {!isSettings && unpinnedHelpNav.length > 0 ? (
              <SidebarSection
                {...sectionProps("Help Center")}
                collapsed={collapsed}
                className="shrink-0"
              >
                {unpinnedHelpNav.map((item) => (
                  <SidebarItem
                    key={item.label}
                    item={item}
                    pathname={pathname}
                    collapsed={collapsed}
                    mutedIcon
                    onClick={revealNavigation}
                    onTogglePin={togglePin}
                  />
                ))}
              </SidebarSection>
            ) : null}
          </LayoutGroup>
          <div className="mt-auto shrink-0 pb-1">
            <div className={collapsed ? "flex justify-center px-1.5" : "px-3"}>
              <Timezone
                collapsed={collapsed}
                initialTimezone={initialTimezone}
                initialServerNow={initialServerNow}
                className={
                  collapsed
                    ? undefined
                    : "h-[30px] px-2.5 py-0 text-[13px] md:text-[13px] [&>span:first-child]:size-4 [&>span:first-child>svg]:size-4"
                }
              />
            </div>
            <Upgrade
              slug={slug}
              collapsed={collapsed}
              initialPlan={initialWorkspace?.plan}
              inviteOnly
              userKey={
                initialDeviceAccounts?.find((account) => account.isCurrent)
                  ?.userId ??
                initialUser?.email ??
                "default"
              }
            />
          </div>
        </nav>
        <div className={cn("shrink-0 pb-2.5 pt-1", collapsed ? "space-y-2 px-1.5" : "space-y-px px-3")}>
          <UpgradeRow slug={slug} collapsed={collapsed} initialPlan={initialWorkspace?.plan} />
          {/* The account row, with help beside it like Create post beside the workspace up top. */}
          <div className={cn("flex items-center", collapsed ? "flex-col-reverse gap-2" : "gap-0.5")}>
            <UserDropdown
              variant="nav"
              collapsed={collapsed}
              initialUser={initialUser}
              initialDeviceAccounts={initialDeviceAccounts}
              className={collapsed ? undefined : "min-w-0 flex-1"}
            />
            {buildBottomNav().map((item) => (
              <ActionTooltip key={item.label} label="Help and docs" side={collapsed ? "right" : "top"}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Help and docs"
                  className={cn(sidebarHeaderActionClassName, "cursor-pointer")}
                >
                  <HelpCircleIcon aria-hidden className="size-[18px]" />
                </a>
              </ActionTooltip>
            ))}
          </div>
        </div>
      </div>
      <SidebarEdge collapsed={collapsed} onToggle={toggleCollapsed} />
      <CreatePostModal
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        workspaceSlug={slug}
        user={initialUser}
      />
    </aside>
    <InboxPanel viewer={initialUser} requests={<RequestInboxBody />} />
    </InboxRoot>
    </SidebarChipContext.Provider>
  );
}
