"use client";

import React from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@featul/ui/components/switch";
import { cn } from "@featul/ui/lib/utils";
import {
  ContrastIcon,
  DropletIcon,
  IdCardIcon,
  ImageIcon,
  RosetteIcon,
  SidebarLayoutIcon,
  SpacingIcon,
} from "@/components/global/icons";
import { useCanEditBranding } from "@/hooks/useWorkspaceAccess";
import { getPlanLimits, normalizePlan, type PlanKey } from "@/lib/plan";
import { fetchWorkspaceBySlug } from "@/lib/workspace/client";
import { setLiveWorkspaceName } from "@/lib/branding/store";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";
import { loadBrandingBySlug, saveBranding, updateWorkspaceName } from "../../../lib/branding/service";
import { applyBrandPrimary } from "../../../types/colors";
import type { BrandingConfig } from "../../../types/branding";
import SectionCard from "../global/SectionCard";
import PlanNotice from "../global/PlanNotice";
import { StarterLockTag } from "../global/locks";
import { PropertyList, PropertyMuted, PropertyRow, propertyInputClass, propertyTextClass, propertyTileRowClass } from "../global/properties";
import { SettingsPlainContext, plainGroupsClass, useSettingsPlain } from "../global/plain";
import LogoUploader from "./LogoUploader";
import { updateWorkspaceNameInCache } from "./cache";
import { ChoiceTiles, ColorSwatches, sidebarChoices, spacingChoices, themeChoices } from "./pickers";

type Theme = "light" | "dark" | "system";
type Spacing = "compact" | "comfortable" | "spacious";
type Side = "left" | "right";

type Look = {
  primaryColor: string;
  theme: Theme;
  layoutStyle: Spacing;
  sidebarPosition: Side;
  hidePoweredBy: boolean;
};

interface BrandingSectionProps {
  slug: string;
  initialHidePoweredBy?: boolean;
  initialPlan?: string;
  initialConfig?: BrandingConfig | null;
  initialWorkspaceName?: string;
}

const DEFAULT_PRIMARY = "#4d96e8";

function lookFrom(config: BrandingConfig | null | undefined, hidePoweredBy?: boolean): Look {
  return {
    primaryColor: config?.primaryColor || DEFAULT_PRIMARY,
    theme: config?.theme === "light" || config?.theme === "dark" ? config.theme : "system",
    layoutStyle:
      config?.layoutStyle === "compact" || config?.layoutStyle === "spacious" ? config.layoutStyle : "comfortable",
    sidebarPosition: config?.sidebarPosition === "right" ? "right" : "left",
    hidePoweredBy: typeof hidePoweredBy === "boolean" ? hidePoweredBy : Boolean(config?.hidePoweredBy),
  };
}

/*
 * Settings → Branding (Paper "Settings · Branding options", 4 · Visual pickers):
 * the name and logo, then how the public board looks, with every choice on show
 * as a swatch or a small picture. Each pick saves straight away.
 */
export default function BrandingSection({
  slug,
  initialHidePoweredBy,
  initialPlan,
  initialConfig,
  initialWorkspaceName,
}: BrandingSectionProps) {
  const queryClient = useQueryClient();
  const plain = useSettingsPlain();
  const { canEditBranding } = useCanEditBranding(slug);

  const [look, setLook] = React.useState<Look>(() => lookFrom(initialConfig, initialHidePoweredBy));
  const [logoUrl, setLogoUrl] = React.useState(String(initialConfig?.logoUrl || ""));
  const [name, setName] = React.useState(String(initialWorkspaceName || ""));
  const savedName = React.useRef(String(initialWorkspaceName || ""));
  const [plan, setPlan] = React.useState<PlanKey>(normalizePlan(initialPlan || "free"));

  // Without server data (an old link straight to the section), read it here once.
  React.useEffect(() => {
    if (initialConfig && initialWorkspaceName) return;
    let mounted = true;
    void (async () => {
      const [config, workspace] = await Promise.all([
        initialConfig ? Promise.resolve(initialConfig) : loadBrandingBySlug(slug).catch(() => null),
        initialWorkspaceName ? Promise.resolve(null) : fetchWorkspaceBySlug(slug).catch(() => null),
      ]);
      if (!mounted) return;
      if (!initialConfig && config) {
        setLook(lookFrom(config, initialHidePoweredBy));
        setLogoUrl(config.logoUrl || "");
      }
      if (workspace) {
        setName(String(workspace.name || ""));
        savedName.current = String(workspace.name || "");
        setPlan(normalizePlan(String(workspace.plan || "free")));
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug, initialConfig, initialHidePoweredBy, initialWorkspaceName]);

  const limits = getPlanLimits(plan);
  const canBrand = canEditBranding && limits.allowBranding === true;
  const canHidePoweredBy = canEditBranding && limits.allowHidePoweredBy === true;
  // Paid-only rows carry a Starter tag that opens the plans, for whoever can change them.
  const brandLocked = canEditBranding && limits.allowBranding !== true;
  const poweredByLocked = canEditBranding && limits.allowHidePoweredBy !== true;

  /** Shows the pick at once and saves it, saying so; puts it back if the save fails. */
  const pick = async (patch: Partial<Look>, done: string) => {
    if (!canEditBranding) {
      toast.error("You don’t have permission to update branding");
      return;
    }
    const before = look;
    const next = { ...look, ...patch };
    setLook(next);
    if (patch.primaryColor) applyBrandPrimary(patch.primaryColor);
    const result = await saveBranding(slug, patch).catch(() => ({ ok: false, message: undefined }));
    if (!result.ok) {
      setLook(before);
      if (patch.primaryColor) applyBrandPrimary(before.primaryColor);
      toast.error(result.message || "Couldn't save branding");
      return;
    }
    toast.success(done);
    captureAnalyticsEvent(analyticsEvents.brandingUpdated, {
      workspace_slug: slug,
      has_logo: Boolean(logoUrl.trim()),
      theme: next.theme,
      layout_style: next.layoutStyle,
      sidebar_position: next.sidebarPosition,
      hide_powered_by: next.hidePoweredBy,
    });
  };

  const saveName = async () => {
    const next = name.trim();
    const previous = savedName.current;
    if (!next) {
      setName(previous);
      return;
    }
    if (next === previous) return;
    if (!canEditBranding) {
      setName(previous);
      toast.error("You don’t have permission to update branding");
      return;
    }
    savedName.current = next;
    setLiveWorkspaceName(slug, next);
    updateWorkspaceNameInCache(queryClient, slug, next);
    const result = await updateWorkspaceName(slug, next).catch(() => ({ ok: false, message: undefined }));
    if (!result.ok) {
      savedName.current = previous;
      setName(previous);
      setLiveWorkspaceName(slug, previous);
      updateWorkspaceNameInCache(queryClient, slug, previous);
      toast.error(result.message || "Couldn't rename the workspace");
      return;
    }
    toast.success("Name updated");
  };

  const content = (
    <div className={plainGroupsClass}>
      <SectionCard title="Brand">
        <PropertyList label="Brand">
          <PropertyRow icon={IdCardIcon} label="Name">
            <input
              aria-label="Workspace name"
              value={name}
              maxLength={15}
              disabled={!canEditBranding}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => void saveName()}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              className={cn(propertyInputClass, "outline-none")}
            />
          </PropertyRow>
          <PropertyRow
            icon={ImageIcon}
            label="Logo"
            action={
              brandLocked ? (
                <StarterLockTag slug={slug} title="Your own logo" note="Shows in the board's top corner and in emails, in place of Featul's." />
              ) : undefined
            }
          >
            <LogoUploader slug={slug} value={logoUrl} onChange={setLogoUrl} disabled={!canBrand} />
          </PropertyRow>
        </PropertyList>
      </SectionCard>
      <SectionCard title="Public board">
        <PropertyList label="Public board">
          <PropertyRow
            icon={DropletIcon}
            label="Colour"
            action={
              brandLocked ? (
                <StarterLockTag slug={slug} title="Your brand colour" note="Buttons, links and votes on the board take it on." />
              ) : undefined
            }
          >
            <ColorSwatches
              value={look.primaryColor}
              onPick={(primaryColor) => void pick({ primaryColor }, "Colour updated")}
              disabled={!canBrand}
            />
          </PropertyRow>
          <PropertyRow icon={ContrastIcon} label="Theme" className={propertyTileRowClass}>
            <ChoiceTiles
              label="Theme"
              value={look.theme}
              choices={themeChoices(look.primaryColor)}
              onPick={(theme) => void pick({ theme }, theme === "system" ? "Theme follows the visitor's system" : `Theme set to ${theme === "dark" ? "Dark" : "Light"}`)}
              disabled={!canEditBranding}
            />
          </PropertyRow>
          <PropertyRow icon={SidebarLayoutIcon} label="Sidebar" className={propertyTileRowClass}>
            <ChoiceTiles
              label="Sidebar position"
              value={look.sidebarPosition}
              choices={sidebarChoices(look.primaryColor)}
              onPick={(sidebarPosition) => void pick({ sidebarPosition }, `Sidebar moved to the ${sidebarPosition}`)}
              disabled={!canEditBranding}
            />
          </PropertyRow>
          <PropertyRow icon={SpacingIcon} label="Spacing" className={propertyTileRowClass}>
            <ChoiceTiles
              label="Spacing between posts"
              value={look.layoutStyle}
              choices={spacingChoices}
              onPick={(layoutStyle) => void pick({ layoutStyle }, `Spacing set to ${layoutStyle[0]?.toUpperCase()}${layoutStyle.slice(1)}`)}
              disabled={!canEditBranding}
            />
          </PropertyRow>
          <PropertyRow
            icon={RosetteIcon}
            label="Powered by"
            action={
              <>
                {poweredByLocked ? (
                  <StarterLockTag slug={slug} title='Hide "Powered by Featul"' note="Takes the line off the bottom of the board." />
                ) : null}
                <Switch
                  checked={!look.hidePoweredBy}
                  onCheckedChange={(shown) => void pick({ hidePoweredBy: !shown }, shown ? "Powered by is shown" : "Powered by is hidden")}
                  aria-label={'Show "Powered by Featul"'}
                  disabled={!canHidePoweredBy}
                />
              </>
            }
          >
            {look.hidePoweredBy ? (
              <PropertyMuted>Hidden from the board</PropertyMuted>
            ) : (
              <span className={cn("truncate", propertyTextClass)}>Shown at the bottom of the board</span>
            )}
          </PropertyRow>
        </PropertyList>
        {brandLocked ? null : <PlanNotice slug={slug} feature="branding" plan={plan} className="mt-3" />}
      </SectionCard>
    </div>
  );

  // The phone settings page gets the window's design too.
  if (plain) return content;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  );
}
