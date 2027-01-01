"use client";

import React from "react";
import { ScrollArea } from "@featul/ui/components/scroll-area";
import { DrawerContent, DrawerTitle } from "@featul/ui/components/drawer";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  FeatulLogoIcon,
  ArrowBackIcon,
} from "@/components/global/icons";
import type { NavItem } from "../../types/nav";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import WorkspaceSwitcher from "./WorkspaceSwitcher";
import Timezone from "./Timezone";
import UserDropdown from "@/components/account/UserDropdown";
import { RequestInboxMenuRow } from "@/components/request-inbox/RequestInbox";

import {
  getSlugFromPath,
  isWorkspaceSettingsPath,
  workspaceBase,
} from "../../config/nav";
import SettingsNav from "@/components/settings/global/SettingsNav";

import { sidebarLeadSlotClassName, sidebarRowClassName } from "./styles";
import { LayoutGroup } from "framer-motion";
import type { DeviceAccount, UserIdentity } from "@/components/account/types";
import { cn } from "@featul/ui/lib/utils";

export default function MobileDrawerContent({
  boardItem,
  pathname,
  primaryNav,
  statusCounts,
  secondaryNav,
  workspaceNav = [],
  helpNav,
  initialTimezone,
  initialServerNow,
  initialWorkspace,
  initialWorkspaces,
  initialUser,
  initialDeviceAccounts,
  onLinkClick,
}: {
  boardItem?: NavItem;
  pathname: string;
  primaryNav: NavItem[];
  statusCounts?: Record<string, number>;
  secondaryNav: NavItem[];
  /** Roadmap, Changelog, Members: the new bar has no tabs for them, so they live here. */
  workspaceNav?: NavItem[];
  helpNav: NavItem[];
  initialTimezone?: string | null;
  initialServerNow?: number;
  initialWorkspace?:
    | {
        id: string;
        name: string;
        slug: string;
        logo?: string | null;
        plan?: "free" | "starter" | "professional" | null;
      }
    | undefined;
  initialWorkspaces?:
    | {
        id: string;
        name: string;
        slug: string;
        logo?: string | null;
        plan?: "free" | "starter" | "professional" | null;
      }[]
    | undefined;
  initialUser?: UserIdentity | undefined;
  initialDeviceAccounts?: DeviceAccount[] | undefined;
  onLinkClick?: () => void;
}) {
  const slug = getSlugFromPath(pathname);
  const isSettings = isWorkspaceSettingsPath(pathname);
  const statusKey = (label: string) => {
    return label.trim().toLowerCase();
  };
  return (
    <DrawerContent className="flex flex-col bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground">
      <VisuallyHidden>
        <DrawerTitle>Menu</DrawerTitle>
      </VisuallyHidden>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-3">
          <div className={cn(sidebarRowClassName, "py-1")}>
            <span className={sidebarLeadSlotClassName}>
              <FeatulLogoIcon className="size-6" size={24} />
            </span>
            <div className="text-lg font-semibold">Featul</div>
          </div>
          <WorkspaceSwitcher
            className="mt-5.5"
            initialWorkspace={initialWorkspace}
            initialWorkspaces={initialWorkspaces}
          />
          <RequestInboxMenuRow className="mt-4" onOpen={onLinkClick} />
          {boardItem ? (
            <SidebarItem
              item={boardItem}
              pathname={pathname}
              mutedIcon
              onClick={onLinkClick}
            />
          ) : null}
          <Timezone
            className="mt-2"
            initialTimezone={initialTimezone}
            initialServerNow={initialServerNow}
          />
        </div>

        {isSettings ? (
          <LayoutGroup id="mobile-settings-nav">
            <SidebarSection>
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
                onClick={onLinkClick}
              />
            </SidebarSection>
            <SidebarSection className="mt-4">
              <SettingsNav onLinkClick={onLinkClick} />
            </SidebarSection>
          </LayoutGroup>
        ) : (
          <LayoutGroup id="mobile-workspace-nav">
            <SidebarSection title="REQUEST">
              {primaryNav.map((item) => (
                <SidebarItem
                  key={item.label}
                  item={item}
                  pathname={pathname}
                  count={
                    statusCounts
                      ? statusCounts[statusKey(item.label)]
                      : undefined
                  }
                  mutedIcon={false}
                  onClick={onLinkClick}
                />
              ))}
            </SidebarSection>
            {workspaceNav.length > 0 ? (
              <SidebarSection title="WORKSPACE">
                {workspaceNav.map((item) => (
                  <SidebarItem
                    key={item.label}
                    item={item}
                    pathname={pathname}
                    mutedIcon
                    onClick={onLinkClick}
                  />
                ))}
              </SidebarSection>
            ) : null}
            {helpNav.length > 0 ? (
              <SidebarSection title="HELP CENTER">
                {helpNav.map((item) => (
                  <SidebarItem
                    key={item.label}
                    item={item}
                    pathname={pathname}
                    mutedIcon
                    onClick={onLinkClick}
                  />
                ))}
              </SidebarSection>
            ) : null}
          </LayoutGroup>
        )}
      </ScrollArea>
      <div className="shrink-0 space-y-1.5 px-3 pb-3 pt-1">
        {secondaryNav.map((item) => (
          <SidebarItem
            key={item.label}
            item={item}
            pathname={pathname}
            mutedIcon
            indicator={false}
            onClick={onLinkClick}
          />
        ))}
        <div className="flex items-center gap-1">
          <UserDropdown
            className="min-w-0 flex-1"
            initialUser={initialUser}
            initialDeviceAccounts={initialDeviceAccounts}
          />
        </div>
      </div>
    </DrawerContent>
  );
}
