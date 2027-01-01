"use client";

import React from "react";
import { DeveloperIcon } from "@/components/global/icons";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PropertyRow, propertyActionClass, propertyValueClass } from "../../global/properties";

type Props = {
  slug?: string;
};

/** Extract `secret` from the widget signing-secret API body. */
function readSecret(data: unknown) {
  if (!data || typeof data !== "object" || !("secret" in data)) return null;
  const secret = (data as { secret?: unknown }).secret;
  return typeof secret === "string" ? secret : null;
}

/** The widget's signing secret as a property: click to copy, Show and Rotate on the right. */
export default function SigningSecretProperty({ slug }: Props) {
  const [secret, setSecret] = React.useState<string | null>(null);
  const [loadingSecret, setLoadingSecret] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);
  const [rotating, setRotating] = React.useState(false);
  const [rotateDialogOpen, setRotateDialogOpen] = React.useState(false);

  React.useEffect(() => {
    if (!slug) return;
    let canceled = false;
    setLoadingSecret(true);
    client.workspace.widgetSecret
      .$get({ slug })
      .then((res) => res.json())
      .then((data) => {
        if (!canceled) setSecret(readSecret(data));
      })
      .catch(() => {
        if (!canceled) toast.error("Could not load signing secret");
      })
      .finally(() => {
        if (!canceled) setLoadingSecret(false);
      });
    return () => {
      canceled = true;
    };
  }, [slug]);

  const handleCopySecret = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    toast.success("Signing secret copied");
  };

  const handleRotateSecret = async () => {
    if (!slug) return;
    setRotating(true);
    try {
      const response = await client.workspace.rotateWidgetSecret.$post({
        slug,
      });
      const data = await response.json();
      const nextSecret = readSecret(data);
      if (!nextSecret) throw new Error("Missing secret");
      setSecret(nextSecret);
      setRevealed(true);
      setRotateDialogOpen(false);
      toast.success("Signing secret rotated");
    } catch {
      toast.error("Could not rotate signing secret");
    } finally {
      setRotating(false);
    }
  };

  // Masked to its last four characters until shown, with a placeholder until it loads.
  const shown = secret ? (revealed ? secret : `••••••••••••${secret.slice(-4)}`) : loadingSecret ? "Loading…" : "Unavailable";

  return (
    <>
      <PropertyRow
        icon={DeveloperIcon}
        label="Signing secret"
        note={
          <>
            Signs people in through <span className="font-mono">featul.identify()</span>. Keep it on your server.
          </>
        }
        action={
          <>
            {secret ? (
              <button
                type="button"
                aria-label={revealed ? "Hide signing secret" : "Show signing secret"}
                aria-pressed={revealed}
                onClick={() => setRevealed((value) => !value)}
                className={propertyActionClass}
              >
                {revealed ? "Hide" : "Show"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setRotateDialogOpen(true)}
              disabled={!slug || !secret || rotating}
              className={propertyActionClass}
            >
              Rotate
            </button>
          </>
        }
      >
        <ActionTooltip label={secret ? "Copy secret" : "Loading secret"}>
          <button
            type="button"
            onClick={handleCopySecret}
            disabled={!secret}
            aria-label="Copy signing secret"
            className={cn(
              propertyValueClass,
              "font-mono text-[12.5px]",
              !secret && (loadingSecret ? "animate-pulse" : notion.faint),
            )}
          >
            <span className="truncate">{shown}</span>
          </button>
        </ActionTooltip>
      </PropertyRow>
      <DestructiveConfirmDialog
        open={rotateDialogOpen}
        onOpenChange={setRotateDialogOpen}
        isPending={rotating}
        onConfirm={handleRotateSecret}
        title="Rotate signing secret?"
        description="Existing signed identities will stop working until you update FEATUL_WIDGET_SECRET on your server. Continue?"
        confirmLabel="Rotate secret"
        pendingLabel="Rotating…"
      />
    </>
  );
}
