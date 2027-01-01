"use client";

import React from "react";
import PlanNotice from "../global/PlanNotice";
import DataImportSection from "./DataImportSection";
import DataExportSection from "./DataExportSection";
import { plainGroupsClass, useSettingsPlain } from "../global/plain";
import type { ImportCounts } from "@/lib/workspace";

type Props = {
  slug: string;
  plan?: string;
  importCounts?: ImportCounts;
};

export default function DataSection({ slug, plan, importCounts }: Props) {
  const plain = useSettingsPlain();
  if (plain) {
    // Settings window: the plan shows beside the Import heading instead of a notice.
    return (
      <div className={plainGroupsClass}>
        <DataImportSection slug={slug} plan={plan} counts={importCounts} />
        <DataExportSection slug={slug} total={importCounts?.total} />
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
