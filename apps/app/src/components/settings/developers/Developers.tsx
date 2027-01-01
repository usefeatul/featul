"use client";

import React from "react";
import ApiKeys from "./ApiKeys";
import DevelopersConnect from "./Connect";
import { isIntegrationsAllowed } from "@/lib/plan";
import { SettingsPlainContext, plainGroupsClass, useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  plan?: string;
};

/**
 * Developers (Paper "Developers 1"): what a key connects to, as rows that open,
 * then the keys themselves. The phone settings page uses the same layout.
 */
export default function DevelopersSection({ slug, plan }: Props) {
  const plain = useSettingsPlain();
  const allowed = isIntegrationsAllowed(plan ?? "free");
  const section = (
    <div className={plainGroupsClass}>
      <DevelopersConnect allowed={allowed} />
      <ApiKeys slug={slug} plan={plan} allowed={allowed} />
    </div>
  );
  if (plain) return section;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{section}</div>
    </SettingsPlainContext.Provider>
  );
}
