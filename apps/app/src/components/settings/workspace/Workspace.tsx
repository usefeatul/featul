"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "@featul/auth/client";
import { cn } from "@featul/ui/lib/utils";
import { DomainIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { workspaceHost } from "@/config/domain";
import TimezoneProperty from "./cards/TimezoneCard";
import WidgetProperties from "./cards/Embed";
import SigningSecretProperty from "./cards/SigningSecretCard";
import DangerZoneCard from "./cards/DangerZoneCard";
import { PropertyList, PropertyRow, propertyActionClass } from "../global/properties";
import { SettingsPlainContext, useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  workspaceId?: string;
  workspaceName?: string;
  workspaceOwnerId?: string;
  timezone?: string;
};

/*
 * Settings → Workspace (Paper "Settings · Workspace and Help Center options",
 * Workspace C): the workspace as a Notion page, its settings as properties and
 * delete as one red line under them.
 */
export default function WorkspaceSection({
  slug,
  workspaceId,
  workspaceName,
  workspaceOwnerId,
  timezone,
}: Props) {
  const { data: session } = useSession();
  const plain = useSettingsPlain();
  // Only the owner can delete a workspace, so hide delete from everyone else.
  const isOwner = Boolean(
    workspaceOwnerId &&
      session?.user?.id &&
      workspaceOwnerId === session.user.id,
  );
  const host = workspaceHost(slug);

  const content = (
    <div className="flex flex-col">
      <PropertyList label="Workspace settings">
        <PropertyRow
          icon={DomainIcon}
          label="Address"
          action={
            <Link href={`/workspaces/${slug}/settings/domain`} className={propertyActionClass}>
              Domain ›
            </Link>
          }
        >
          <a
            href={`https://${host}`}
            target="_blank"
            rel="noreferrer"
            className={cn("min-w-0 truncate text-sm leading-[18px]", notion.text, notion.link)}
          >
            {host}
          </a>
        </PropertyRow>
        <TimezoneProperty slug={slug} initialTimezone={timezone} />
        <WidgetProperties workspaceId={workspaceId} />
        <SigningSecretProperty slug={slug} />
      </PropertyList>
      {isOwner ? (
        <div className={cn("mt-6 border-t pt-4", notion.divider)}>
          <DangerZoneCard slug={slug} workspaceName={workspaceName} />
        </div>
      ) : null}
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
