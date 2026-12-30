"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { Drawer } from "@featul/ui/components/drawer";
import { useWorkspaceNav } from "@/hooks/useWorkspaceNav";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import type { HelpSettings } from "@featul/api/help/queries";
import {
  buildBottomNav,
  buildHelpNav,
  buildHelpTab,
  buildSettingsNav,
  getSlugFromPath,
  isWorkspaceSettingsPath,
} from "../../config/nav";
import MobileBottomBar from "./MobileBottomBar";
import ClassicMobileBottomBar from "@/components/classic/sidebar/MobileBottomBar";
import MobileDrawerContent from "./MobileDrawerContent";
import { InboxPanel, InboxRoot } from "@/components/notifications/Inbox";
import { CreatePostModal } from "../post/CreatePostModal";
import type { DeviceAccount, UserIdentity } from "@/components/account/types";

export default function MobileSidebar({
  className = "",
  classic = false,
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
  /** The classic dashboard keeps its labelled bar with More. */
  classic?: boolean;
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
  // Classic shows four of these as tabs and the rest in the drawer; the new bar has none of them.
  const secondaryNav = classic
    ? [...workspaceNav.slice(4), ...buildBottomNav()]
    : buildBottomNav();
  const drawerWorkspaceNav = classic
    ? []
    : workspaceNav.filter((item) => item.label !== "Help Center");
  const settingsNav = React.useMemo(() => buildSettingsNav(slug), [slug]);
  const isSettings = isWorkspaceSettingsPath(pathname);
  const [open, setOpen] = React.useState(false);
  const [createPostOpen, setCreatePostOpen] = React.useState(false);

  return (
    <InboxRoot>
    <div className={cn("lg:hidden", className)}>
      <Drawer direction="right" open={open} onOpenChange={setOpen}>
        {classic ? (
          <ClassicMobileBottomBar
            items={isSettings ? settingsNav : workspaceNav}
          />
        ) : (
          <MobileBottomBar onCreate={() => setCreatePostOpen(true)} />
        )}
        <MobileDrawerContent
          boardItem={middleNav.find((item) => item.label === "My Board")}
          pathname={pathname}
          primaryNav={primaryNav}
          statusCounts={statusCounts ?? undefined}
          initialTimezone={initialTimezone}
          initialServerNow={initialServerNow}
          secondaryNav={secondaryNav}
          workspaceNav={drawerWorkspaceNav}
          barActions={!classic}
          helpNav={help.isVisible ? buildHelpNav(slug) : []}
          initialWorkspace={initialWorkspace}
          initialWorkspaces={initialWorkspaces}
          initialUser={initialUser}
          initialDeviceAccounts={initialDeviceAccounts}
          onLinkClick={() => setOpen(false)}
        />
      </Drawer>
    </div>
    {classic ? null : (
      <>
        <InboxPanel viewer={initialUser} />
        <CreatePostModal
          open={createPostOpen}
          onOpenChange={setCreatePostOpen}
          workspaceSlug={slug}
          user={initialUser}
        />
      </>
    )}
    </InboxRoot>
  );
}
