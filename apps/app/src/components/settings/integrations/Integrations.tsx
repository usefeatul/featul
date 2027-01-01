"use client";

import React from "react";
import PlanNotice from "../global/PlanNotice";
import SlackCard from "./SlackCard";
import DiscordCard from "./DiscordCard";
import SuggestIntegrationCard from "./SuggestIntegrationCard";
import GithubSync from "./GithubSync";
import { useIntegrations, type Integration } from "@/hooks/useIntegrations";
import { isIntegrationsAllowed } from "@/lib/plan";
import SectionCard from "../global/SectionCard";
import { plainGroupsClass, useSettingsPlain } from "../global/plain";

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
  // Settings window: one tool open at a time, GitHub first since it has the most to set.
  const [openTool, setOpenTool] = React.useState<string | null>("github");
  const toggleTool = (tool: string) => () =>
    setOpenTool((current) => (current === tool ? null : tool));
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
      open={openTool === "slack"}
      onToggle={toggleTool("slack")}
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
      open={openTool === "discord"}
      onToggle={toggleTool("discord")}
      disabled={
        isLoading ||
        (pendingIntegration !== null &&
          pendingIntegration !== "discord") ||
        !discordActionsEnabled
      }
    />
  );

  if (plain) {
    // Settings window (Paper "1 + 4 · B"): every tool is a row that opens in
    // place to say what it does; GitHub's linked issues follow as their own table.
    return (
      <div className={plainGroupsClass}>
        <SectionCard
          title="Connections"
          meta={allowIntegrations ? undefined : "Starter plan and up"}
          description="Send new requests to your team's tools and keep the roadmap in step with GitHub."
        >
          <div className="flex flex-col gap-0.5 pt-1">
            <GithubSync
              slug={slug}
              allowed={allowIntegrations}
              part="row"
              open={openTool === "github"}
              onToggle={toggleTool("github")}
            />
            {slackCard}
            {discordCard}
          </div>
        </SectionCard>
        <GithubSync slug={slug} allowed={allowIntegrations} part="settings" />
        <SuggestIntegrationCard />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="workspace-connections" className="space-y-4">
        <h2
          id="workspace-connections"
          className="px-1 text-sm font-medium leading-6 text-foreground"
        >
          Workspace connections
        </h2>
        <div className="space-y-4">
          {slackCard}
          {discordCard}
          <GithubSync slug={slug} allowed={allowIntegrations} />
        </div>
      </section>
      <SuggestIntegrationCard />
      <PlanNotice slug={slug} plan={plan} feature="integrations" />
    </div>
  );
}
