"use client";

import React from "react";
import GithubSync from "./GithubSync";
import { IntegrationsFooter, RequestEvent } from "./events";
import type { Integration } from "@/hooks/useIntegrations";
import { isIntegrationsAllowed } from "@/lib/plan";
import { PlanLockGhost } from "../global/empty";
import { SettingsPlainContext, plainGroupsClass, useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  plan?: string;
  initialIntegrations?: Integration[];
};

/**
 * Paper "Settings · Integrations options", 4 · By event: what happens when a
 * request comes in (the webhook tools it posts to), what happens when a GitHub
 * issue changes, the linked issues, then a line naming what's connected.
 * The phone settings page uses the same layout.
 */
export default function IntegrationsSection({ slug, plan, initialIntegrations }: Props) {
  const allowed = isIntegrationsAllowed(plan ?? "free");
  const plain = useSettingsPlain();

  // Free plan (Paper "Integrations B · Lock ghost"): the events become the lock ghost; the
  // footer stays so a workspace that moved down a plan can still disconnect its tools.
  const section = !allowed ? (
    <div className={plainGroupsClass}>
      <PlanLockGhost
        slug={slug}
        plan={plan}
        kind="plug"
        label="Integrations"
        title="Integrations come with Starter"
        line="New requests in Slack or Discord, and GitHub issues that move them along."
      />
      <IntegrationsFooter slug={slug} initialIntegrations={initialIntegrations} />
    </div>
  ) : (
    <div className={plainGroupsClass}>
      <RequestEvent slug={slug} allowed={allowed} initialIntegrations={initialIntegrations} />
      <GithubSync slug={slug} allowed={allowed} part="events" />
      <GithubSync slug={slug} allowed={allowed} part="settings" />
      <IntegrationsFooter slug={slug} initialIntegrations={initialIntegrations} />
    </div>
  );
  if (plain) return section;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{section}</div>
    </SettingsPlainContext.Provider>
  );
}
