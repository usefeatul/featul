"use client";

import React from "react";
import { SlackIcon } from "@/components/global/icons";
import type { Integration } from "@/hooks/useIntegrations";
import WebhookIntegrationCard from "./WebhookIntegrationCard";

interface SlackCardProps {
  upgradeHref?: string;
  integration?: Integration;
  onConnect?: (webhookUrl: string) => Promise<boolean>;
  onDisconnect?: () => Promise<boolean>;
  onTest?: () => Promise<boolean>;
  isPending?: boolean;
  disabled?: boolean;
}

/**
 * Slack integration card with connect/disconnect functionality
 */
export default function SlackCard({
  upgradeHref,
  integration,
  onConnect,
  onDisconnect,
  onTest,
  isPending = false,
  disabled = false,
}: SlackCardProps) {
  return (
    <WebhookIntegrationCard
      upgradeHref={upgradeHref}
      type="slack"
      title="Slack"
      icon={<SlackIcon className="w-5 h-5" />}
      connectedDescription="Connected! You'll receive notifications in your Slack channel when new submissions are posted."
      disconnectedDescription="Connect your Slack workspace to get notified when a new request is submitted."
      rowDescription="New requests post to a Slack channel."
      integration={integration}
      onConnect={onConnect}
      onDisconnect={onDisconnect}
      onTest={onTest}
      isPending={isPending}
      disabled={disabled}
    />
  );
}
