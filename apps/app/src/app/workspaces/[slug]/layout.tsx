import { Container } from "@/components/global/container";
import { readPrefs } from "@/lib/prefs.server";
import { PrefsSync } from "@/components/providers/PrefsProvider";
import { ScaledBackground } from "@/components/global/ScaledBackground";
import BrandVarsEffect from "@/components/global/BrandVarsEffect";
import Sidebar from "@/components/sidebar/Sidebar";
import MobileSidebar from "@/components/sidebar/MobileSidebar";
import { WorkspaceEvents } from "@/components/global/WorkspaceEvents";
import WorkspaceShortcutsDrawer from "@/components/global/WorkspaceShortcutsDrawer";
import {
  getBrandingColorsBySlug,
  getWorkspaceStatusCounts,
  getWorkspaceHelpSettings,
  getWorkspaceTimezoneBySlug,
  getWorkspaceBySlug,
  listUserWorkspaces,
  getWorkspaceDomainInfoBySlug,
  listWorkspaceMembersForSeed,
} from "@/lib/workspace";
import { QuerySeed } from "@/components/global/QuerySeed";
import { teamQueryKeys } from "@/lib/team/keys";
import WorkspaceHeader from "@/components/global/WorkspaceHeader";
import {
  getServerSession,
  listServerDeviceAccounts,
} from "@featul/auth/session";
import { redirect } from "next/navigation";
import UnauthorizedWorkspace from "@/components/global/Unauthorized";
import { EditorHeaderProvider } from "@/components/changelog/EditorHeaderContext";
import { WelcomeTourGate } from "@/components/onboarding/WelcomeTourGate";
import SettingsWindow from "@/components/settings/window/SettingsWindow";
import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { parseSidebarPins, sidebarPinsCookieName } from "@/lib/sidebar/pins";
import { loadSettingsWindow } from "@/lib/settings.actions";
import { loadSettingsSectionExtras } from "@/lib/settings/server-api";
import { SETTINGS_SECTION_HEADER, settingsWindowKey } from "@/lib/settings/keys";
import { SECTIONS } from "@/config/sections";

export const revalidate = 30;

/** Desktop content panel: full height, divided from the sidebar by one straight line. */
const workspacePanelClass = [
  "flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-background",
  "lg:relative lg:h-(--workspace-frame-height) lg:border-l lg:border-black/[0.07] dark:lg:border-white/[0.07]",
].join(" ");

/** Where floating bars go (components/global/Docked). Above the bottom bar on phones. */
const dock = (
  <div
    data-dock
    className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--workspace-mobile-nav-height)+0.75rem)] z-30 flex justify-center px-4 lg:bottom-6"
  />
);

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const initialSidebarCollapsed =
    cookieStore.get("featul_sidebar_collapsed")?.value === "true";
  const initialSidebarPins = parseSidebarPins(
    cookieStore.get(sidebarPinsCookieName(slug))?.value,
  );
  // A refresh with the settings window open loads its data with the page, so
  // the window paints filled in instead of empty for a moment.
  const settingsSection = (await headers()).get(SETTINGS_SECTION_HEADER);
  const settingsOpen = SECTIONS.some((s) => s.value === settingsSection && s.value !== "appearance");
  const session = await getServerSession();
  const userId = session?.user?.id || null;
  if (!userId) {
    redirect(`/auth/signin?redirect=/workspaces/${slug}`);
  }
  const [
    branding,
    counts,
    timezone,
    ws,
    workspaceList,
    domainInfo,
    deviceAccounts,
    helpSettings,
    members,
    settingsWindow,
    settingsExtras,
    accountPrefs,
  ] = await Promise.all([
    getBrandingColorsBySlug(slug),
    getWorkspaceStatusCounts(slug),
    getWorkspaceTimezoneBySlug(slug),
    getWorkspaceBySlug(slug),
    userId ? listUserWorkspaces(userId) : Promise.resolve([]),
    getWorkspaceDomainInfoBySlug(slug),
    listServerDeviceAccounts(),
    getWorkspaceHelpSettings(slug),
    // The requests header shows the team's faces; load them now so a refresh paints them.
    listWorkspaceMembersForSeed(slug).catch(() => null),
    settingsOpen ? loadSettingsWindow(slug).catch(() => null) : Promise.resolve(null),
    settingsOpen && settingsSection ? loadSettingsSectionExtras(slug, settingsSection) : Promise.resolve([]),
    readPrefs(userId),
  ]);
  const hasAccess = workspaceList.some((w) => w.slug === slug);
  const fallbackSlug = workspaceList[0]?.slug || null;
  if (!hasAccess) {
    return <UnauthorizedWorkspace slug={slug} fallbackSlug={fallbackSlug} />;
  }
  const initialClosedSections = (
    cookieStore.get("featul_sidebar_closed")?.value ?? ""
  )
    .split(",")
    .filter(Boolean);
  const { primary: p } = branding;
  const serverNow = Date.now();
  const sidebarProps = {
    initialCollapsed: initialSidebarCollapsed,
    initialPins: initialSidebarPins,
    initialCounts: counts,
    initialHelp: helpSettings,
    initialTimezone: timezone,
    initialServerNow: serverNow,
    initialWorkspace: ws || undefined,
    initialDomainInfo: domainInfo || undefined,
    initialWorkspaces: workspaceList,
    initialUser: session?.user,
    initialDeviceAccounts: deviceAccounts,
  };
  const scrollArea = (
    <div
      data-workspace-scroll
      className="min-h-0 flex-1 overflow-y-auto overscroll-none px-4 pb-[calc(var(--workspace-mobile-nav-height)+2rem)] sm:px-8 lg:px-12 lg:pb-8 xl:px-16 has-[[data-page-empty]]:flex has-[[data-page-empty]]:flex-col has-[[data-page-empty]]:lg:pb-0 [&>section:has([data-page-empty])]:flex [&>section:has([data-page-empty])]:flex-1 [&>section:has([data-page-empty])]:flex-col [&>section:has([data-page-empty])]:space-y-0 [&>section:has([data-page-empty])]:pb-36 has-[[data-changelog-editor]]:px-0 has-[[data-changelog-editor]]:pb-0 has-[[data-request-detail]]:overflow-hidden has-[[data-request-detail]]:pb-0 has-[[data-member-detail]]:overflow-hidden has-[[data-member-detail]]:pb-0 has-[[data-roadmap]]:flex has-[[data-roadmap]]:flex-col has-[[data-roadmap]]:overflow-hidden has-[[data-roadmap]]:lg:pb-0"
    >
      {children}
    </div>
  );
  return (
    <ScaledBackground>
      {/* Signing in doesn't reload the page, so the account's Appearance settings come in here. */}
      <PrefsSync prefs={accountPrefs.prefs} saved={accountPrefs.saved} />
      <Container
        className="workspace-shell fixed inset-0 flex h-dvh overflow-hidden overscroll-none bg-background lg:bg-sidebar"
        maxWidth="full"
        noPadding
      >
        <style>{`:root{--primary:${p};--ring:${p};--sidebar-primary:${p};--workspace-mobile-nav-height:calc(3.5rem + env(safe-area-inset-bottom));--workspace-frame-height:100dvh;} html:has(.workspace-shell),body:has(.workspace-shell){overflow:hidden;overscroll-behavior:none;}`}</style>
        <BrandVarsEffect primary={p} />
        {members ? <QuerySeed entries={[{ queryKey: teamQueryKeys.members(slug), data: members }]} /> : null}
        {settingsWindow ? (
          <QuerySeed entries={[{ queryKey: settingsWindowKey(slug), data: settingsWindow }, ...settingsExtras]} />
        ) : null}
        <WorkspaceEvents slug={slug} />
        <Sidebar {...sidebarProps} initialClosedSections={initialClosedSections} />
        <main data-peek-frame className={workspacePanelClass}>
          <EditorHeaderProvider>
            <WorkspaceHeader />
            {scrollArea}
          </EditorHeaderProvider>
          {dock}
        </main>
        <Suspense fallback={null}>
          <SettingsWindow slug={slug} workspaceName={ws?.name ?? slug} workspaceLogo={ws?.logo} />
        </Suspense>
        <MobileSidebar
          initialCounts={counts}
          initialHelp={helpSettings}
          initialTimezone={timezone}
          initialServerNow={serverNow}
          initialWorkspace={ws || undefined}
          initialDomainInfo={domainInfo || undefined}
          initialWorkspaces={workspaceList}
          initialUser={session?.user}
          initialDeviceAccounts={deviceAccounts}
        />
        <WorkspaceShortcutsDrawer />
        {ws ? (
          <Suspense fallback={null}>
            <WelcomeTourGate
              userId={userId}
              workspaceName={ws?.name ?? slug}
              workspaceSlug={ws.slug}
            />
          </Suspense>
        ) : null}
      </Container>
    </ScaledBackground>
  );
}
