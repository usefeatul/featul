"use client";

import React from "react";
import { DiscordIcon } from "@/components/global/icons";
import type { Integration } from "@/hooks/useIntegrations";
import WebhookIntegrationCard from "./WebhookIntegrationCard";

interface DiscordCardProps {
  upgradeHref?: string;
  integration?: Integration;
  onConnect?: (webhookUrl: string) => Promise<boolean>;
  onDisconnect?: () => Promise<boolean>;
  onTest?: () => Promise<boolean>;
  isPending?: boolean;
  disabled?: boolean;
}

/**
 * Discord integration card with connect/disconnect functionality
 */
export default function DiscordCard({
  upgradeHref,
  integration,
  onConnect,
  onDisconnect,
  onTest,
  isPending = false,
  disabled = false,
}: DiscordCardProps) {
  return (
    <WebhookIntegrationCard
      upgradeHref={upgradeHref}
      type="discord"
      title="Discord"
      icon={DiscordIcon}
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
