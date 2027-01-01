"use client";

import React from "react";
import SlackCard from "./SlackCard";
import DiscordCard from "./DiscordCard";
import SuggestIntegrationCard from "./SuggestIntegrationCard";
import GithubSync from "./GithubSync";
import { useIntegrations, type Integration } from "@/hooks/useIntegrations";
import { isIntegrationsAllowed } from "@/lib/plan";
import { PropertyList } from "../global/properties";
import { SettingsPlainContext, plainGroupsClass, useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
  plan?: string;
  initialIntegrations?: Integration[];
};

export default function IntegrationsSection({
  slug,
  plan,
  initialIntegrations,
}: Props) {
  const [pendingIntegration, setPendingIntegration] = React.useState<
    string | null
  >(null);
  const allowIntegrations = isIntegrationsAllowed(plan ?? "free");
  const upgradeHref = allowIntegrations
    ? undefined
    : `/workspaces/${slug}/settings/billing`;

  const plain = useSettingsPlain();
  const { isLoading, connect, disconnect, test, getIntegration } =
    useIntegrations({ workspaceSlug: slug, initialData: initialIntegrations });

  const slackIntegration = getIntegration("slack");
  const discordIntegration = getIntegration("discord");
  const slackActionsEnabled = allowIntegrations || Boolean(slackIntegration);
  const discordActionsEnabled =
    allowIntegrations || Boolean(discordIntegration);

  const handleConnectDiscord = async (webhookUrl: string) => {
    setPendingIntegration("discord");
    try {
      return await connect("discord", webhookUrl);
    } finally {
      setPendingIntegration(null);
    }
  };

  const handleConnectSlack = async (webhookUrl: string) => {
    setPendingIntegration("slack");
    try {
      return await connect("slack", webhookUrl);
    } finally {
      setPendingIntegration(null);
    }
  };

  const handleDisconnectDiscord = async () => {
    setPendingIntegration("discord");
    try {
      return await disconnect("discord");
    } finally {
      setPendingIntegration(null);
    }
  };

  const handleDisconnectSlack = async () => {
    setPendingIntegration("slack");
    try {
      return await disconnect("slack");
    } finally {
      setPendingIntegration(null);
    }
  };

  const handleTestDiscord = async () => {
    setPendingIntegration("discord");
    try {
      return await test("discord");
    } finally {
      setPendingIntegration(null);
    }
  };

  const handleTestSlack = async () => {
    setPendingIntegration("slack");
    try {
      return await test("slack");
    } finally {
      setPendingIntegration(null);
    }
  };

  const slackCard = (
    <SlackCard
      upgradeHref={upgradeHref}
      integration={slackIntegration}
      onConnect={handleConnectSlack}
      onDisconnect={handleDisconnectSlack}
      onTest={allowIntegrations ? handleTestSlack : undefined}
      isPending={pendingIntegration === "slack"}
      disabled={
        isLoading ||
        (pendingIntegration !== null && pendingIntegration !== "slack") ||
        !slackActionsEnabled
      }
    />
  );
  const discordCard = (
    <DiscordCard
      upgradeHref={upgradeHref}
      integration={discordIntegration}
      onConnect={handleConnectDiscord}
      onDisconnect={handleDisconnectDiscord}
      onTest={allowIntegrations ? handleTestDiscord : undefined}
      isPending={pendingIntegration === "discord"}
      disabled={
        isLoading ||
        (pendingIntegration !== null &&
          pendingIntegration !== "discord") ||
        !discordActionsEnabled
      }
    />
  );

  // Paper "Settings · Integrations options", 1 · Tool properties: each tool is
  // a property with a green tick and what it does, its actions at the right
  // edge; GitHub's roadmap rules follow as their own properties, then its
  // linked issues. The phone settings page uses the same layout.
  const section = (
    <div className={plainGroupsClass}>
      <PropertyList label="Connected tools">
        <GithubSync slug={slug} allowed={allowIntegrations} part="row" />
        {slackCard}
        {discordCard}
      </PropertyList>
      <GithubSync slug={slug} allowed={allowIntegrations} part="rules" />
      <GithubSync slug={slug} allowed={allowIntegrations} part="settings" />
      <SuggestIntegrationCard />
    </div>
  );
  if (plain) return section;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{section}</div>
    </SettingsPlainContext.Provider>
  );
}
