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
      icon={SlackIcon}
      rowDescription="Posts each new request"
      integration={integration}
      onConnect={onConnect}
      onDisconnect={onDisconnect}
      onTest={onTest}
      isPending={isPending}
      disabled={disabled}
    />
  );
}
