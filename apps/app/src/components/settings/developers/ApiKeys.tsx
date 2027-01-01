"use client";

import { apiKeysKey } from "@/lib/settings/keys";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { Input } from "@featul/ui/components/input";
import { KeyIcon } from "@/components/global/icons";
import { LoadingButton } from "@/components/global/LoadingButton";
import { DestructiveConfirmDialog } from "@/components/global/DestructiveConfirmDialog";
import CopyValueButton from "@/components/settings/domain/CopyValueButton";
import { useTimeLabel } from "@/components/providers/PrefsProvider";
import SectionCard from "../global/SectionCard";
import { SettingsDialogShell } from "../global/SettingsDialogShell";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PlainEmptyTable, PlanLockGhost } from "../global/empty";
import { PlainCellMenu, PlainDangerItem, PlainTable, plainTableRowClass } from "../global/plain";

type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: Date | string | null;
  createdAt: Date | string;
  createdByName: string | null;
};

export const DOCS_URL = "https://featul.com/docs/developers/api";
export const MCP_DOCS_URL = "https://featul.com/docs/developers/mcp";
export const MCP_URL = "https://api.featul.com/mcp";

export function claudeCodeCommand(key: string) {
  return `claude mcp add --transport http featul ${MCP_URL} --header "Authorization: Bearer ${key}"`;
}

async function errorMessage(res: { json: () => Promise<unknown> }, fallback: string) {
  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  return body?.message || fallback;
}

function CreateKeyDialog({
  open,
  onOpenChange,
  slug,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  onCreated: () => void;
}) {
  const [name, setName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [createdKey, setCreatedKey] = React.useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setName("");
      setCreatedKey(null);
    }
    onOpenChange(next);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await client.apiKey.create.$post({ slug, name: name.trim() });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to create API key"));
      const data = (await res.json()) as { key: string };
      setCreatedKey(data.key);
      onCreated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create API key");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      title={createdKey ? "Copy your API key" : "Create API key"}
      icon={<KeyIcon className="size-4" />}
      width="default"
      dismissOnOutside={!createdKey}
    >
      {createdKey ? (
        <div className="space-y-3">
          <p className="text-sm text-accent">
            Store it as a secret in your CI, for example <code>FEATUL_API_KEY</code>. You
            won&apos;t be able to see it again.
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-border/60 px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-xs text-foreground">{createdKey}</code>
            <CopyValueButton value={createdKey} label="API key" />
          </div>
          <p className="text-sm text-accent">
            To let Claude Code triage feedback and draft changelog entries, run this. For Cursor and
            other assistants,{" "}
            <a href={MCP_DOCS_URL} target="_blank" rel="noreferrer" className="text-primary hover:underline">
              see the MCP setup
            </a>
            .
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-border/60 px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-xs text-foreground">
              {claudeCodeCommand(createdKey)}
            </code>
            <CopyValueButton value={claudeCodeCommand(createdKey)} label="Command" />
          </div>
          <div className="flex justify-end">
            <LoadingButton type="button" onClick={() => handleOpenChange(false)}>
              Done
            </LoadingButton>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <p className="text-sm text-accent">
            Give the key a name so you know where it&apos;s used, like &quot;GitHub Actions&quot;.
          </p>
          <Input
            autoFocus
            value={name}
            maxLength={64}
            placeholder="GitHub Actions"
            onChange={(event) => setName(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <LoadingButton
              type="button"
              variant="card"
              disabled={saving}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </LoadingButton>
            <LoadingButton type="submit" loading={saving} disabled={!name.trim()}>
              Create key
            </LoadingButton>
          </div>
        </form>
      )}
    </SettingsDialogShell>
  );
}

/** Workspace API keys for the REST API and MCP server, e.g. publishing changelog entries from CI. */
/** The workspace's API keys. The settings window loads it ahead of time too. */
export function apiKeysQuery(slug: string) {
  return {
    queryKey: apiKeysKey(slug),
    queryFn: async (): Promise<ApiKey[]> => {
      const res = await client.apiKey.list.$get({ slug });
      if (!res.ok) return [];
      const data = (await res.json()) as { keys?: ApiKey[] };
      return Array.isArray(data.keys) ? data.keys : [];
    },
    staleTime: 30_000,
  };
}

export default function ApiKeys({
  slug,
  plan,
  allowed,
  meta,
}: {
  slug: string;
  plan?: string;
  allowed: boolean;
  /** Quiet text beside the heading, such as the plan it needs. */
  meta?: React.ReactNode;
}) {
  const timeLabel = useTimeLabel();
  const { data: keys = [], isLoading, refetch } = useQuery<ApiKey[]>(apiKeysQuery(slug));

  const [createOpen, setCreateOpen] = React.useState(false);
  const [actionOpenId, setActionOpenId] = React.useState<string | null>(null);
  const [revoking, setRevoking] = React.useState<ApiKey | null>(null);
  const [isRevoking, setIsRevoking] = React.useState(false);

  const handleRevoke = async () => {
    if (!revoking) return;
    setIsRevoking(true);
    try {
      const res = await client.apiKey.revoke.$post({ slug, keyId: revoking.id });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to revoke API key"));
      toast.success("API key revoked");
      setRevoking(null);
      await refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to revoke API key");
    } finally {
      setIsRevoking(false);
    }
  };

  const dialogs = (
    <>
      <CreateKeyDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        slug={slug}
        onCreated={() => void refetch()}
      />
      <DestructiveConfirmDialog
        open={Boolean(revoking)}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
        isPending={isRevoking}
        onConfirm={() => void handleRevoke()}
        title="Revoke API key?"
        description={`Anything using "${revoking?.name ?? ""}" will stop working immediately.`}
        confirmLabel="Revoke"
        pendingLabel="Revoking..."
      />
    </>
  );

  const empty = keys.length === 0 && !isLoading;
  // Keys are quiet rows, revoke sits in the hover menu. How to use them is in Connect above.
  return (
    <SectionCard
      title="API keys"
      meta={meta ?? (keys.length > 0 ? `${keys.length}` : undefined)}
      action={
        // On the free plan the lock ghost below has the way in; keys kept from a paid plan
        // still list, so they can be revoked.
        !allowed && empty ? undefined : (
          <Button type="button" disabled={!allowed} onClick={() => setCreateOpen(true)}>
            Create key
          </Button>
        )
      }
    >
      {!allowed && empty ? (
        // Paper "Developers B · Lock ghost".
        <PlanLockGhost
          slug={slug}
          plan={plan}
          kind="key"
          label="API keys"
          title="API keys come with Starter"
          line="Connect Claude Code, Cursor or your own scripts."
        />
      ) : empty ? (
        <PlainEmptyTable
          kind="key"
          label="API keys"
          head={
            <>
              <span className="flex-1">Name</span>
              <span className="hidden w-28 shrink-0 sm:block">Last used</span>
              <span className="hidden w-28 shrink-0 sm:block">Created by</span>
              <span className="w-28 shrink-0 pr-4 text-right">Key</span>
            </>
          }
          title="No API keys yet"
          line="Create one to publish changelog entries from CI or connect Claude and Cursor."
          action={allowed ? { label: "Create key", onClick: () => setCreateOpen(true) } : undefined}
        />
      ) : (
      <PlainTable
        label="API keys"
        head={
          <>
            <span className="flex-1">Name</span>
            <span className="hidden w-28 shrink-0 sm:block">Last used</span>
            <span className="hidden w-28 shrink-0 sm:block">Created by</span>
            <span className="w-28 shrink-0 pr-4 text-right">Key</span>
          </>
        }
      >
        {keys.map((key) => (
          <div key={key.id} role="row" className={plainTableRowClass}>
            <span role="cell" className="min-w-0 flex-1 truncate font-medium">{key.name}</span>
            <span role="cell" className={cn("hidden w-28 shrink-0 truncate text-xs sm:block", notion.label)}>
              {key.lastUsedAt ? timeLabel(new Date(key.lastUsedAt).toISOString()) : "Never"}
            </span>
            <span role="cell" className={cn("hidden w-28 shrink-0 truncate text-xs sm:block", notion.label)}>{key.createdByName || "None"}</span>
            <PlainCellMenu
              className="w-28"
              value={<span className="font-mono">{key.prefix}…</span>}
              label={`${key.name} key`}
              open={actionOpenId === key.id}
              onOpenChange={(open) => setActionOpenId(open ? key.id : null)}
            >
              <PlainDangerItem
                onClick={() => {
                  setActionOpenId(null);
                  setRevoking(key);
                }}
              >
                Revoke key
              </PlainDangerItem>
            </PlainCellMenu>
          </div>
        ))}
      </PlainTable>
      )}
      {dialogs}
    </SectionCard>
  );
}
