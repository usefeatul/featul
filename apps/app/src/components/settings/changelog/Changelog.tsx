"use client";

import React from "react";
import ChangelogVisibility from "./ChangelogVisibility";
import ChangelogTags, { type ChangelogTag } from "./ChangelogTags";
import ChangelogRssFeed from "./ChangelogRssFeed";
import { plainGroupsClass, useSettingsPlain } from "../global/plain";

export default function ChangelogSection({
  slug,
  initialIsVisible,
  initialPlan,
  initialTags,
  customDomain,
}: {
  slug: string;
  initialIsVisible?: boolean;
  initialPlan?: string;
  initialTags?: ChangelogTag[];
  customDomain?: string | null;
}) {
  const plain = useSettingsPlain();
  return (
    <div className={plain ? plainGroupsClass : "space-y-8"}>
      <ChangelogVisibility slug={slug} initialIsVisible={initialIsVisible} />
      <ChangelogRssFeed slug={slug} customDomain={customDomain} />
      <ChangelogTags slug={slug} initialPlan={initialPlan} initialTags={initialTags} />
    </div>
  );
}
