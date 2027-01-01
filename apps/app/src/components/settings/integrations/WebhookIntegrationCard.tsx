"use client";

import React, { useState } from "react";
import type { ReactNode } from "react";
import type { Integration, IntegrationType } from "@/hooks/useIntegrations";
import WebhookDialog from "./WebhookDialog";
import { ToolAction, ToolActions, ToolRow, ToolSentence } from "./row";

type WebhookIntegrationCardProps = {
  upgradeHref?: string;
  type: IntegrationType;
  title: string;
  icon: ReactNode;
  /** What it does, as a sentence, when its row is open. */
  rowDescription: string;
  /** Whether its row is open, and how to open or close it. */
  open?: boolean;
  onToggle?: () => void;
  integration?: Integration;
  onConnect?: (webhookUrl: string) => Promise<boolean>;
  onDisconnect?: () => Promise<boolean>;
  onTest?: () => Promise<boolean>;
  isPending?: boolean;
  disabled?: boolean;
};

/** A webhook tool (Slack, Discord) as a row in Integrations, with the dialog to connect it. */
export default function WebhookIntegrationCard({
  upgradeHref,
  type,
  title,
  icon,
  rowDescription,
  open,
  onToggle,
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

  return (
    <>
      {isConnected ? (
        <ToolRow
          icon={icon}
          name={title}
          status={isPending ? "Working…" : "Posting new requests"}
          open={open}
          onToggle={onToggle}
        >
          <ToolSentence strong>{rowDescription}</ToolSentence>
          <ToolActions>
            {onTest && !upgradeHref ? (
              <ToolAction onClick={() => void onTest()} disabled={disabled || isPending}>
                Send a test
              </ToolAction>
            ) : null}
            <ToolAction onClick={() => void onDisconnect?.()} disabled={disabled || isPending}>
              Disconnect
            </ToolAction>
          </ToolActions>
        </ToolRow>
      ) : (
        <ToolRow
          icon={icon}
          name={title}
          connect={
            upgradeHref
              ? { hint: "Would post new requests", label: "Upgrade", href: upgradeHref }
              : {
                  hint: "Would post new requests",
                  label: isPending ? "Connecting…" : "Connect",
                  onClick: () => setDialogOpen(true),
                  disabled: disabled || isPending,
                }
          }
        />
      )}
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
