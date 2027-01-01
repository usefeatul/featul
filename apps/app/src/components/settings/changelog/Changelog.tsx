"use client";

import React from "react";
import { workspaceHost } from "@/config/domain";
import ChangelogVisibility from "./ChangelogVisibility";
import ChangelogTags, { type ChangelogTag } from "./ChangelogTags";
import ChangelogRssFeed from "./ChangelogRssFeed";
import { PropertyList } from "../global/properties";
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain";

/*
 * Settings → Changelog: the public switch and the RSS feed as Notion page
 * properties, like Help Center, then the tags table.
 */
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
  const host = customDomain?.trim() || workspaceHost(slug);
  const content = (
    <div className={plainGroupsClass}>
      <PropertyList label="Changelog settings">
        <ChangelogVisibility slug={slug} host={host} initialIsVisible={initialIsVisible} />
        <ChangelogRssFeed host={host} />
      </PropertyList>
      <ChangelogTags slug={slug} initialPlan={initialPlan} initialTags={initialTags} />
    </div>
  );
  if (plain) return content;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  );
}
