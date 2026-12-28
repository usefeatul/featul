"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { Drawer } from "@featul/ui/components/drawer";
import { useWorkspaceNav } from "@/hooks/useWorkspaceNav";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import type { HelpNavSummary } from "@featul/api/help/queries";
import {
  buildBottomNav,
  buildHelpNav,
  buildHelpTab,
  getHelpNavCounts,
  buildSettingsNav,
  getSlugFromPath,
  isWorkspaceSettingsPath,
} from "../../config/nav";
import MobileBottomBar from "./MobileBottomBar";
import MobileDrawerContent from "./MobileDrawerContent";
import type { DeviceAccount, UserIdentity } from "@/components/account/types";

export default function MobileSidebar({
  className = "",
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
  initialCounts?: Record<string, number>;
  initialHelp?: HelpNavSummary;
  initialTimezone?: string | null;
  initialServerNow?: number;
  initialWorkspace:
    | {
        id: string;
        name: string;
        slug: string;
        logo?: string | null;
        customDomain?: string | null;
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
  initialUser?: UserIdentity | undefined;
  initialDeviceAccounts?: DeviceAccount[] | undefined;
}) {
  const pathname = usePathname() || "/";
  const slug = getSlugFromPath(pathname);
  const { primaryNav, middleNav, statusCounts } = useWorkspaceNav(
    slug,
    initialWorkspace || null,
    initialCounts,
    initialDomainInfo || null,
  );
  const help = useHelpSettings(slug, initialHelp);
  const workspaceNav = middleNav.filter((item) => item.label !== "My Board");
  if (help.isVisible) workspaceNav.splice(2, 0, buildHelpTab(slug));
  const secondaryNav = [...workspaceNav.slice(4), ...buildBottomNav()];
  const settingsNav = React.useMemo(() => buildSettingsNav(slug), [slug]);
  const isSettings = isWorkspaceSettingsPath(pathname);
  const [open, setOpen] = React.useState(false);

  return (
    <div className={cn("lg:hidden", className)}>
      <Drawer direction="right" open={open} onOpenChange={setOpen}>
        <MobileBottomBar
          items={isSettings ? settingsNav : workspaceNav}
        />
        <MobileDrawerContent
          boardItem={middleNav.find((item) => item.label === "My Board")}
          pathname={pathname}
          primaryNav={primaryNav}
          statusCounts={statusCounts ?? undefined}
          initialTimezone={initialTimezone}
          initialServerNow={initialServerNow}
          secondaryNav={secondaryNav}
          helpNav={help.isVisible ? buildHelpNav(slug) : []}
          helpCounts={getHelpNavCounts(help.data)}
          initialWorkspace={initialWorkspace}
          initialWorkspaces={initialWorkspaces}
          initialUser={initialUser}
          initialDeviceAccounts={initialDeviceAccounts}
          onLinkClick={() => setOpen(false)}
        />
      </Drawer>
    </div>
  );
}
