"use client";

import React, { useState } from "react";
import type { Integration, IntegrationType } from "@/hooks/useIntegrations";
import WebhookDialog from "./WebhookDialog";
import { ConnectAction, ConnectedValue } from "./GithubSync";
import { PropertyEmpty, PropertyRow, propertyActionClass, propertyDangerActionClass } from "../global/properties";

type WebhookIntegrationCardProps = {
  upgradeHref?: string;
  type: IntegrationType;
  title: string;
  /** The tool's logo, drawn where a property's icon goes. */
  icon: React.ComponentType<{ className?: string }>;
  /** What it does once connected, after the green tick. */
  rowDescription: string;
  integration?: Integration;
  onConnect?: (webhookUrl: string) => Promise<boolean>;
  onDisconnect?: () => Promise<boolean>;
  onTest?: () => Promise<boolean>;
  isPending?: boolean;
  disabled?: boolean;
};

/** A webhook tool (Slack, Discord) as a property in Integrations, with the dialog to connect it. */
export default function WebhookIntegrationCard({
  upgradeHref,
  type,
  title,
  icon: Logo,
  rowDescription,
  integration,
  onConnect,
  onDisconnect,
  onTest,
  isPending = false,
  disabled = false,
}: WebhookIntegrationCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const isConnected = !!integration;

  const handleConnect = async (webhookUrl: string): Promise<boolean> => {
    if (!upgradeHref && onConnect) {
      return await onConnect(webhookUrl);
    }
    return false;
  };

  const action = isConnected ? (
    <>
      {onTest && !upgradeHref ? (
        <button type="button" onClick={() => void onTest()} disabled={disabled || isPending} className={propertyActionClass}>
          Send test
        </button>
      ) : null}
      <button type="button" onClick={() => void onDisconnect?.()} disabled={disabled || isPending} className={propertyDangerActionClass}>
        Disconnect
      </button>
    </>
  ) : upgradeHref ? (
    <ConnectAction href={upgradeHref}>Upgrade</ConnectAction>
  ) : (
    <ConnectAction onClick={() => setDialogOpen(true)} disabled={disabled || isPending}>
      {isPending ? "Connecting…" : "Connect"}
    </ConnectAction>
  );

  return (
    <>
      <PropertyRow icon={Logo} label={title} action={action}>
        {isConnected ? (
          <ConnectedValue>{isPending ? "Working…" : rowDescription}</ConnectedValue>
        ) : (
          <PropertyEmpty />
        )}
      </PropertyRow>
      <WebhookDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        type={type}
        onConnect={handleConnect}
        isPending={isPending}
      />
    </>
  );
}
