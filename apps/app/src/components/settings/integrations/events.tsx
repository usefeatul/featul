"use client";

import React from "react";
import Link from "next/link";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { DiscordIcon, GitHubIcon, RequestsIcon, SlackIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { useIntegrations, type Integration, type IntegrationType } from "@/hooks/useIntegrations";
import SectionCard from "../global/SectionCard";
import { PropertyList, PropertyRow, propertyActionClass, propertyTextClass } from "../global/properties";
import WebhookDialog from "./WebhookDialog";
import { useGithubSync } from "./GithubSync";

type Tool = {
  type: IntegrationType;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
};

const WEBHOOK_TOOLS: Tool[] = [
  { type: "slack", name: "Slack", icon: SlackIcon },
  { type: "discord", name: "Discord", icon: DiscordIcon },
];

const chipClass = cn(
  "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 text-sm leading-5 transition-colors disabled:cursor-default disabled:opacity-60",
);
const connectedChipClass = cn(
  chipClass,
  "bg-[#F1F1EF] text-[#37352F] hover:bg-[#E3E2E0] dark:bg-[#2F2F2F] dark:text-[#E6E6E6] dark:hover:bg-[#373737]",
);
const addChipClass = cn(
  chipClass,
  "group border border-dashed border-[#E3E2E0] text-[#787774] hover:bg-[#F1F1EF] hover:text-[#37352F] dark:border-[#373737] dark:text-[#9B9B9B] dark:hover:bg-[#2F2F2F] dark:hover:text-[#E6E6E6]",
);

/** A tool's logo, greyed out until it's connected; it takes its colours back on hover. */
function GrayLogo({ icon: Icon }: { icon: Tool["icon"] }) {
  return <Icon className="size-3.5 shrink-0 opacity-60 grayscale transition group-hover:opacity-100 group-hover:grayscale-0" />;
}

/**
 * "When a request comes in" (Paper "Settings · Integrations options", 4 · By event):
 * one New request property that posts to each connected webhook tool, with an
 * outlined chip to add the ones that aren't connected yet.
 */
export function RequestEvent({
  slug,
  allowed,
  initialIntegrations,
}: {
  slug: string;
  allowed: boolean;
  initialIntegrations?: Integration[];
}) {
  const { isLoading, connect, disconnect, test, getIntegration } = useIntegrations({
    workspaceSlug: slug,
    initialData: initialIntegrations,
  });
  const [pending, setPending] = React.useState<IntegrationType | null>(null);
  const [dialog, setDialog] = React.useState<IntegrationType | null>(null);
  const [menu, setMenu] = React.useState<IntegrationType | null>(null);

  const run = async (type: IntegrationType, work: () => Promise<boolean>) => {
    setPending(type);
    try {
      return await work();
    } finally {
      setPending(null);
    }
  };

  const connected = WEBHOOK_TOOLS.filter((tool) => getIntegration(tool.type));
  const missing = WEBHOOK_TOOLS.filter((tool) => !getIntegration(tool.type));
  const busy = isLoading || pending !== null;

  const testAll = async () => {
    for (const tool of connected) await run(tool.type, () => test(tool.type));
  };

  return (
    <SectionCard title="When a request comes in" description="From the portal, the widget or your team.">
      <PropertyList label="When a request comes in">
        <PropertyRow
          icon={RequestsIcon}
          label="New request"
          action={
            connected.length > 0 && allowed ? (
              <button type="button" onClick={() => void testAll()} disabled={busy} className={propertyActionClass}>
                {pending ? "Sending…" : "Send test"}
              </button>
            ) : null
          }
        >
          <span className={cn("flex min-w-0 flex-wrap items-center gap-1.5 py-1.5", propertyTextClass)}>
            <span className={notion.label}>Post to</span>
            {connected.map((tool) => (
              <Popover key={tool.type} open={menu === tool.type} onOpenChange={(open) => setMenu(open ? tool.type : null)}>
                <PopoverTrigger asChild>
                  <button type="button" disabled={busy} className={connectedChipClass} aria-label={`${tool.name} actions`}>
                    <tool.icon className="size-3.5 shrink-0" />
                    {tool.name}
                  </button>
                </PopoverTrigger>
                <PopoverContent list align="start" className="min-w-0 w-fit">
                  <PopoverList>
                    {allowed ? (
                      <PopoverListItem
                        role="menuitem"
                        onClick={() => {
                          setMenu(null);
                          void run(tool.type, () => test(tool.type));
                        }}
                      >
                        <span className="text-sm">Send test</span>
                      </PopoverListItem>
                    ) : null}
                    <PopoverListItem
                      role="menuitem"
                      onClick={() => {
                        setMenu(null);
                        void run(tool.type, () => disconnect(tool.type));
                      }}
                    >
                      <span className="text-sm text-red-500">Disconnect</span>
                    </PopoverListItem>
                  </PopoverList>
                </PopoverContent>
              </Popover>
            ))}
            {missing.map((tool) =>
              allowed ? (
                <button
                  key={tool.type}
                  type="button"
                  disabled={busy}
                  onClick={() => setDialog(tool.type)}
                  className={addChipClass}
                >
                  <GrayLogo icon={tool.icon} />
                  {pending === tool.type ? "Connecting…" : tool.name}
                </button>
              ) : (
                <Link key={tool.type} href={`/workspaces/${slug}/settings/billing`} className={addChipClass}>
                  <GrayLogo icon={tool.icon} />
                  {tool.name}
                </Link>
              ),
            )}
          </span>
        </PropertyRow>
      </PropertyList>
      {WEBHOOK_TOOLS.map((tool) => (
        <WebhookDialog
          key={tool.type}
          open={dialog === tool.type}
          onOpenChange={(open) => setDialog(open ? tool.type : null)}
          type={tool.type}
          onConnect={(url) => run(tool.type, () => connect(tool.type, url))}
          isPending={pending === tool.type}
        />
      ))}
    </SectionCard>
  );
}

/** The last line: which tools are connected, a menu to disconnect them, and a way to ask for another. */
export function IntegrationsFooter({
  slug,
  initialIntegrations,
}: {
  slug: string;
  initialIntegrations?: Integration[];
}) {
  const { disconnect, getIntegration } = useIntegrations({
    workspaceSlug: slug,
    initialData: initialIntegrations,
  });
  const github = useGithubSync(slug);
  const [open, setOpen] = React.useState(false);

  const tools: { name: string; icon: Tool["icon"]; disconnect: () => Promise<unknown> }[] = [
    ...(github.connected ? [{ name: "GitHub", icon: GitHubIcon, disconnect: github.disconnect }] : []),
    ...WEBHOOK_TOOLS.filter((tool) => getIntegration(tool.type)).map((tool) => ({
      name: tool.name,
      icon: tool.icon,
      disconnect: () => disconnect(tool.type),
    })),
  ];

  const linkClass = cn("cursor-pointer", notion.text, notion.link);

  return (
    <p className={cn("flex flex-wrap items-center gap-x-1 border-t pt-4 text-[13px] leading-[18px]", notion.divider, notion.faint)}>
      {tools.length > 0 ? (
        <>
          <span>Connected: {tools.map((tool) => tool.name).join(", ")}</span>
          <span aria-hidden>·</span>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button type="button" className={linkClass}>
                Manage
              </button>
            </PopoverTrigger>
            <PopoverContent list align="start" className="min-w-0 w-fit">
              <PopoverList>
                {tools.map((tool) => (
                  <PopoverListItem
                    key={tool.name}
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      void tool.disconnect();
                    }}
                  >
                    <tool.icon className="size-4 shrink-0" />
                    <span className="text-sm">{tool.name}</span>
                    <span className="ml-4 text-sm text-red-500">Disconnect</span>
                  </PopoverListItem>
                ))}
              </PopoverList>
            </PopoverContent>
          </Popover>
          <span aria-hidden>·</span>
        </>
      ) : null}
      <span>
        Missing a tool?{" "}
        <a href="https://feedback.featul.com" target="_blank" rel="noopener noreferrer" className={linkClass}>
          Suggest one
        </a>
      </span>
    </p>
  );
}
