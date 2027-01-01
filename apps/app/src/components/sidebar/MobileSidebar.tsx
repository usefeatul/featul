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
  getSlugFromPath,
} from "../../config/nav";
import MobileBottomBar from "./MobileBottomBar";
import MobileDrawerContent from "./MobileDrawerContent";
import { InboxPanel, InboxRoot } from "@/components/notifications/Inbox";
import { RequestInboxBody } from "@/components/request-inbox/RequestInbox";
import { CreatePostModal } from "../post/CreatePostModal";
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
  // The bottom bar has no tabs for these, so the drawer lists them.
  const secondaryNav = buildBottomNav();
  const drawerWorkspaceNav = workspaceNav.filter((item) => item.label !== "Help Center");
  const [open, setOpen] = React.useState(false);
  const [createPostOpen, setCreatePostOpen] = React.useState(false);

  return (
    <InboxRoot workspaceSlug={slug}>
    <div className={cn("lg:hidden", className)}>
      <Drawer direction="right" open={open} onOpenChange={setOpen}>
        <MobileBottomBar onCreate={() => setCreatePostOpen(true)} />
        <MobileDrawerContent
          boardItem={middleNav.find((item) => item.label === "My Board")}
          pathname={pathname}
          primaryNav={primaryNav}
          statusCounts={statusCounts ?? undefined}
          initialTimezone={initialTimezone}
          initialServerNow={initialServerNow}
          secondaryNav={secondaryNav}
          workspaceNav={drawerWorkspaceNav}
          helpNav={help.isVisible ? buildHelpNav(slug) : []}
          initialWorkspace={initialWorkspace}
          initialWorkspaces={initialWorkspaces}
          initialUser={initialUser}
          initialDeviceAccounts={initialDeviceAccounts}
          onLinkClick={() => setOpen(false)}
        />
      </Drawer>
    </div>
    <InboxPanel viewer={initialUser} requests={<RequestInboxBody />} />
    <CreatePostModal
      open={createPostOpen}
      onOpenChange={setCreatePostOpen}
      workspaceSlug={slug}
      user={initialUser}
    />
    </InboxRoot>
  );
}
