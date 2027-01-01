"use client";

import React from "react";
import PlanNotice from "../global/PlanNotice";
import ApiKeys from "./ApiKeys";
import { isIntegrationsAllowed } from "@/lib/plan";
import { useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  plan?: string;
};

export default function DevelopersSection({ slug, plan }: Props) {
  const plain = useSettingsPlain();
  const allowed = isIntegrationsAllowed(plan ?? "free");
  if (plain) {
    // Window: the plan it needs sits beside the heading instead of a line underneath.
    return <ApiKeys slug={slug} allowed={allowed} meta={allowed ? undefined : "Starter and Professional"} />;
  }
  return (
    <div className="space-y-8">
      <ApiKeys slug={slug} allowed={isIntegrationsAllowed(plan ?? "free")} />
      <PlanNotice slug={slug} plan={plan} feature="integrations" />
    </div>
  );
}
