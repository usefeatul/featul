"use client";

import React from "react";
import PlanNotice from "../global/PlanNotice";
import DataImportSection from "./DataImportSection";
import DataExportSection from "./DataExportSection";
import { plainGroupsClass, useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  plan?: string;
};

export default function DataSection({ slug, plan }: Props) {
  const plain = useSettingsPlain();
  if (plain) {
    // Settings window: the plan shows beside the Import heading instead of a notice.
    return (
      <div className={plainGroupsClass}>
        <DataImportSection slug={slug} plan={plan} />
        <DataExportSection slug={slug} />
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <DataImportSection slug={slug} plan={plan} />
      <DataExportSection slug={slug} />
      <PlanNotice slug={slug} feature="data_imports" plan={plan} />
    </div>
  );
}
