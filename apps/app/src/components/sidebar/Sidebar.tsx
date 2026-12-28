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
  EditIcon as WorkspaceCreateIcon,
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
import Upgrade from "./upgrade";
import SidebarToggle from "./toggle";

const SIDEBAR_COLLAPSED_COOKIE = "featul_sidebar_collapsed";
const CLOSED_SECTIONS_COOKIE = "featul_sidebar_closed";

const toolbarButtonClass =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[11px]! border-0 bg-transparent bg-none p-0 text-neutral-600 shadow-none ring-0 transition-colors before:hidden hover:bg-black/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-transparent dark:bg-none dark:text-neutral-300 dark:shadow-none dark:hover:bg-white/[0.07] [&_svg]:size-5";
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
    <aside
      aria-label="Workspace sidebar"
      data-collapsed={collapsed ? "true" : "false"}
      className={cn(
        "hidden h-dvh shrink-0 bg-sidebar text-sidebar-foreground lg:flex",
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
            "flex shrink-0 items-center gap-1",
            collapsed ? "flex-col px-1.5 pb-2 pt-2" : "h-11 px-3",
          )}
        >
          <WorkspaceSwitcher
            className={collapsed ? "" : "min-w-0 flex-1"}
            initialWorkspace={initialWorkspace}
            initialWorkspaces={initialWorkspaces}
            collapsed={collapsed}
          />
          <SidebarToggle collapsed={collapsed} onToggle={toggleCollapsed} />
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
          <div className="mt-auto shrink-0 pb-3">
            <Upgrade
              slug={slug}
              collapsed={collapsed}
              initialPlan={initialWorkspace?.plan}
              userKey={
                initialDeviceAccounts?.find((account) => account.isCurrent)
                  ?.userId ??
                initialUser?.email ??
                "default"
              }
            />
          </div>
        </nav>
        <div className="shrink-0">
          <div className={collapsed ? "flex justify-center px-1.5" : "px-3"}>
            <Timezone
              collapsed={collapsed}
              initialTimezone={initialTimezone}
              initialServerNow={initialServerNow}
            />
          </div>
          <div
            className={cn(
              "flex items-center py-3",
              collapsed ? "flex-col gap-2 px-1.5" : "justify-between px-5",
            )}
          >
            {buildBottomNav().map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className={toolbarButtonClass}
              >
                <item.icon className="size-5" />
              </a>
            ))}
            <button
              type="button"
              onClick={openCreatePost}
              aria-label="Create post"
              title="Create post"
              aria-haspopup="dialog"
              className={cn(
                toolbarButtonClass,
                "bg-white text-foreground shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.1)] hover:bg-white hover:text-primary dark:bg-white/[0.1] dark:hover:bg-white/[0.14]",
                "rounded-[12px]!",
                !collapsed && "w-14",
              )}
            >
              <WorkspaceCreateIcon className="size-5" />
            </button>
            <Search compact className={toolbarButtonClass} />
          </div>
        </div>
      </div>
      <CreatePostModal
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        workspaceSlug={slug}
        user={initialUser}
      />
    </aside>
    </SidebarChipContext.Provider>
  );
}
