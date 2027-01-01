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
  open?: boolean;
  onToggle?: () => void;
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
  open,
  onToggle,
}: DiscordCardProps) {
  return (
    <WebhookIntegrationCard
      upgradeHref={upgradeHref}
      type="discord"
      title="Discord"
      icon={<DiscordIcon className="size-4" />}
      rowDescription="Each new request is posted to your Discord channel"
      integration={integration}
      onConnect={onConnect}
      onDisconnect={onDisconnect}
      onTest={onTest}
      isPending={isPending}
      disabled={disabled}
      open={open}
      onToggle={onToggle}
    />
  );
}
