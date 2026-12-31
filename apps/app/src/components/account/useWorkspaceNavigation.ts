"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { fetchUserWorkspaces } from "@/lib/workspace/client";
import { canOpenSettingsWindow, openSettingsWindow } from "@/lib/settings/window";

/** Trim and drop empty workspace slugs. */
function mapWorkspaceSlugs(slugs: Array<string | undefined>): string[] {
  return slugs
    .map((slug) => String(slug || "").trim())
    .filter(Boolean);
}

/** Navigate to profile/branding/switch targets. Falls back to /workspaces/new. */
export function useWorkspaceNavigation(currentSlug: string) {
  const router = useRouter();

  const getWorkspaceSlugs = React.useCallback(async () => {
    const workspaces = await fetchUserWorkspaces();
    return mapWorkspaceSlugs(workspaces.map((workspace) => workspace.slug));
  }, []);

  const resolveWorkspaceSlug = React.useCallback(async () => {
    if (currentSlug) return currentSlug;

    try {
      const workspaceSlugs = await getWorkspaceSlugs();
      return workspaceSlugs[0] || "";
    } catch {
      return "";
    }
  }, [currentSlug, getWorkspaceSlugs]);

  const pushWorkspaceRoute = React.useCallback(
    async (path: "settings/account" | "settings/branding") => {
      const targetSlug = await resolveWorkspaceSlug();

      // Inside the same workspace, settings open as a window over the page when that's the person's pick.
      if (targetSlug && targetSlug === currentSlug && canOpenSettingsWindow()) {
        openSettingsWindow(path.replace("settings/", ""));
        return;
      }

      if (targetSlug) {
        router.push(`/workspaces/${targetSlug}/${path}`);
      } else {
        router.push("/workspaces/new");
      }
    },
    [currentSlug, resolveWorkspaceSlug, router],
  );

  const navigateToAccountProfile = React.useCallback(async () => {
    await pushWorkspaceRoute("settings/account");
  }, [pushWorkspaceRoute]);

  const navigateToBrandingSettings = React.useCallback(async () => {
    await pushWorkspaceRoute("settings/branding");
  }, [pushWorkspaceRoute]);

  const navigateAfterSwitch = React.useCallback(async () => {
    const accessibleSlugs = await getWorkspaceSlugs();
    const targetSlug = accessibleSlugs.includes(currentSlug)
      ? currentSlug
      : accessibleSlugs[0] || "";

    if (targetSlug) {
      router.push(`/workspaces/${targetSlug}`);
    } else {
      router.push("/workspaces/new");
    }
  }, [currentSlug, getWorkspaceSlugs, router]);

  return {
    navigateAfterSwitch,
    navigateToAccountProfile,
    navigateToBrandingSettings,
  };
}
