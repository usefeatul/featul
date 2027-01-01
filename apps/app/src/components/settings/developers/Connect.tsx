"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { CursorIcon } from "@featul/ui/icons/cursor";
import { CodeIcon } from "@featul/ui/icons/code";
import { notion } from "@/components/requests/page/notion";
import CopyValueButton from "@/components/settings/domain/CopyValueButton";
import SectionCard from "../global/SectionCard";
import { ToolAction, ToolActions, ToolRow, ToolSentence } from "../integrations/row";
import { DOCS_URL, MCP_DOCS_URL, MCP_URL, claudeCodeCommand } from "./ApiKeys";

const REST_URL = "https://api.featul.com/v1";
/** Keys are only shown once, when they're made, so commands hold a stand-in to replace. */
const KEY_STAND_IN = "ftl_your_key";

type Tool = "claude" | "mcp" | "rest";

/** Claude's orange mark. */
function ClaudeMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <g stroke="#D97757" strokeWidth="1.9" strokeLinecap="round">
        <path d="M8 1.8v12.4M1.8 8h12.4M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8" />
      </g>
    </svg>
  );
}

/** Cursor's mark on a white tile, so it reads in dark mode too. */
function CursorMark() {
  return (
    <span className="flex size-4 items-center justify-center rounded-[4px] bg-white ring-1 ring-black/10 dark:ring-0">
      <CursorIcon size={12} />
    </span>
  );
}

/** One line of code to copy: a command, an address or a header. */
function CopyLine({ value, label }: { value: string; label: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-lg border border-[#e9e9e7] bg-white py-1 pr-1 pl-2.5 dark:border-white/[0.07] dark:bg-[#191919]",
      )}
    >
      <code className={cn("min-w-0 flex-1 overflow-x-auto font-mono text-xs leading-6 whitespace-nowrap", notion.text)}>
        {value}
      </code>
      <CopyValueButton value={value} label={label} className="size-6 shrink-0 rounded-md p-0" />
    </div>
  );
}

/**
 * What an API key connects to (Paper "Developers 1"): Claude Code, other MCP
 * apps and the REST API, each a row that opens to the one thing to copy.
 */
export default function DevelopersConnect({ allowed }: { allowed: boolean }) {
  const [open, setOpen] = React.useState<Tool | null>("claude");
  const toggle = (tool: Tool) => () => setOpen((current) => (current === tool ? null : tool));

  return (
    <SectionCard
      title="Connect"
      meta={allowed ? "Uses one of your API keys" : "Starter plan and up"}
    >
      <div className="flex flex-col gap-0.5 pt-1">
        <ToolRow
          icon={<ClaudeMark />}
          name="Claude Code"
          status="Triage feedback, draft changelog entries"
          tick={false}
          open={open === "claude"}
          onToggle={toggle("claude")}
        >
          <ToolSentence>
            Run this in your terminal, with one of your keys in place of{" "}
            <code className="font-mono text-xs">{KEY_STAND_IN}</code>.
          </ToolSentence>
          <CopyLine value={claudeCodeCommand(KEY_STAND_IN)} label="command" />
          <ToolActions>
            <ToolAction href={MCP_DOCS_URL}>MCP setup</ToolAction>
          </ToolActions>
        </ToolRow>
        <ToolRow
          icon={<CursorMark />}
          name="Cursor and other MCP apps"
          status="api.featul.com/mcp"
          tick={false}
          open={open === "mcp"}
          onToggle={toggle("mcp")}
        >
          <ToolSentence>Add this server in your app&apos;s MCP settings, and send your key with it.</ToolSentence>
          <div className="flex flex-col gap-1.5">
            <CopyLine value={MCP_URL} label="server address" />
            <CopyLine value={`Authorization: Bearer ${KEY_STAND_IN}`} label="header" />
          </div>
          <ToolActions>
            <ToolAction href={MCP_DOCS_URL}>MCP setup</ToolAction>
          </ToolActions>
        </ToolRow>
        <ToolRow
          icon={<CodeIcon size={16} className={notion.icon} />}
          name="REST API"
          status="Publish changelog entries from CI"
          tick={false}
          open={open === "rest"}
          onToggle={toggle("rest")}
        >
          <ToolSentence>
            Send your key as a Bearer token. Entries you publish are credited to whoever made the key.
          </ToolSentence>
          <CopyLine value={REST_URL} label="API address" />
          <ToolActions>
            <ToolAction href={DOCS_URL}>API docs</ToolAction>
          </ToolActions>
        </ToolRow>
      </div>
    </SectionCard>
  );
}
