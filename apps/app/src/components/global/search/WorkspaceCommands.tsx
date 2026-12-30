"use client";

import React from "react";
import { CommandGroup, CommandItem } from "@featul/ui/components/command";
import { useSession } from "@featul/auth/client";
import {
  ArrowBigUp,
  ChangelogIcon,
  LoaderIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/global/icons";
import { CreatePostModal } from "@/components/post/CreatePostModal";
import StatusIcon from "@/components/requests/StatusIcon";
import {
  buildPalettePages,
  PALETTE_HOME_IDS,
  type PalettePage,
} from "@/config/commands";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import { useWorkspaceNav } from "@/hooks/useWorkspaceNav";
import { matchEntries } from "@/utils/search/match";
import { HighlightMatch, SearchEmptyState, SearchStatusMessage } from "./shared";
import type { WorkspaceSearchResult } from "../WorkspaceSearchAction";

const MAX_PAGES = 7;
const MAX_REQUESTS = 6;

// `!` because globals.css gives command rows the larger control radius.
const rowClass =
  "group my-0 h-[34px] shrink-0 gap-3 rounded-[8px]! px-2.5 py-0 text-foreground hover:bg-muted hover:text-foreground aria-selected:bg-muted aria-selected:text-foreground data-[selected=true]:[&_svg:not([class*='text-'])]:text-foreground";

const groupClass =
  "[&_[cmdk-group-heading]]:flex [&_[cmdk-group-heading]]:h-7 [&_[cmdk-group-heading]]:items-center [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground";

const matchClass = "bg-transparent text-primary";

type Command = {
  id: string;
  label: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string[];
  run: () => void;
};

export type CommandListProps = {
  workspaceSlug: string;
  /** What is in the input, trimmed. */
  query: string;
  /** The query the request results belong to. */
  searchedQuery: string;
  results: WorkspaceSearchResult[];
  isSearching: boolean;
  minQueryLength: number;
  isMac: boolean;
  onNavigate: (href: string, external?: boolean) => void;
  onCreatePost: () => void;
  onOpenResult: (result: WorkspaceSearchResult) => void;
  onSearchAll: () => void;
};

function PageRow({
  page,
  query,
  onSelect,
}: {
  page: PalettePage;
  query: string;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={`page:${page.id}`} onSelect={onSelect} className={rowClass}>
      <page.icon className="size-4" />
      <span className="truncate">
        <HighlightMatch text={page.label} query={query} className={matchClass} />
      </span>
      {page.section ? (
        <span className="truncate text-[13px] text-muted-foreground">
          {page.section}
        </span>
      ) : null}
      {query ? (
        <span
          aria-hidden
          className="ml-auto hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:inline"
        >
          ↵
        </span>
      ) : null}
    </CommandItem>
  );
}

function CommandRow({
  command,
  query,
}: {
  command: Command;
  query: string;
}) {
  return (
    <CommandItem value={`command:${command.id}`} onSelect={command.run} className={rowClass}>
      <command.icon className="size-4" />
      <span className="truncate">
        <HighlightMatch text={command.label} query={query} className={matchClass} />
      </span>
      {command.shortcut ? (
        <span aria-hidden className="ml-auto flex shrink-0 items-center gap-1">
          {command.shortcut.map((key) => (
            <kbd
              key={key}
              className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[7px] border border-border px-1.5 font-heading text-[11px] leading-none text-muted-foreground"
            >
              {key}
            </kbd>
          ))}
        </span>
      ) : null}
    </CommandItem>
  );
}

/** Commands, pages and requests in one list. */
function WorkspaceCommandList({
  workspaceSlug,
  query,
  searchedQuery,
  results,
  isSearching,
  minQueryLength,
  isMac,
  onNavigate,
  onCreatePost,
  onOpenResult,
  onSearchAll,
}: CommandListProps) {
  const help = useHelpSettings(workspaceSlug);
  const { verifiedCustomDomain } = useWorkspaceNav(workspaceSlug);
  const pages = React.useMemo(
    () =>
      buildPalettePages({
        slug: workspaceSlug,
        customDomain: verifiedCustomDomain,
        helpVisible: help.isVisible,
      }),
    [workspaceSlug, verifiedCustomDomain, help.isVisible],
  );

  const commands: Command[] = [
    {
      id: "new-request",
      label: "New request",
      keywords: "create add post idea feedback",
      icon: PlusIcon,
      shortcut: [isMac ? "⌘" : "Ctrl", "C"],
      run: onCreatePost,
    },
    {
      id: "new-changelog",
      label: "New changelog entry",
      keywords: "create publish update release",
      icon: ChangelogIcon,
      run: () => onNavigate(`/workspaces/${workspaceSlug}/changelog/new`),
    },
  ];

  const matchedPages = query
    ? matchEntries(pages, query, MAX_PAGES)
    : PALETTE_HOME_IDS.flatMap((id) => pages.find((page) => page.id === id) ?? []);
  const matchedCommands = query
    ? matchEntries(commands, query, commands.length)
    : commands;
  const longEnough = query.length >= minQueryLength;
  const requests = longEnough && !isSearching ? results.slice(0, MAX_REQUESTS) : [];
  const nothingLocal = matchedPages.length === 0 && matchedCommands.length === 0;

  const commandGroup = matchedCommands.length ? (
    <CommandGroup heading="Commands" className={groupClass}>
      {matchedCommands.map((command) => (
        <CommandRow key={command.id} command={command} query={query} />
      ))}
    </CommandGroup>
  ) : null;

  const pageGroup = matchedPages.length ? (
    <CommandGroup heading={query ? "Pages" : "Go to"} className={groupClass}>
      {matchedPages.map((page) => (
        <PageRow
          key={page.id}
          page={page}
          query={query}
          onSelect={() => onNavigate(page.href, page.external)}
        />
      ))}
    </CommandGroup>
  ) : null;

  return (
    <>
      {/* Commands lead until something is typed; then the matching pages do. */}
      {query ? pageGroup : commandGroup}
      {query ? commandGroup : pageGroup}

      {requests.length ? (
        <CommandGroup heading="Requests" className={groupClass}>
          {requests.map((result) => (
            <CommandItem
              key={result.id}
              value={`request:${result.id}`}
              onSelect={() => onOpenResult(result)}
              className={rowClass}
            >
              <StatusIcon
                status={result.roadmapStatus || "pending"}
                className="size-4 shrink-0 text-foreground/80"
              />
              <span className="min-w-0 flex-1 truncate" title={result.title}>
                <HighlightMatch
                  text={result.title}
                  query={searchedQuery}
                  className={matchClass}
                />
              </span>
              <span
                className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground"
                title={`${result.upvotes ?? 0} upvotes`}
              >
                <ArrowBigUp className="size-3" aria-hidden />
                {result.upvotes ?? 0}
              </span>
            </CommandItem>
          ))}
          <CommandItem
            value="search-all"
            onSelect={onSearchAll}
            className={`${rowClass} text-primary hover:text-primary aria-selected:text-primary`}
          >
            <SearchIcon className="size-4 text-primary" size={16} />
            <span className="truncate">
              See all requests matching &ldquo;{query}&rdquo;
            </span>
          </CommandItem>
        </CommandGroup>
      ) : null}

      {longEnough && isSearching ? (
        <SearchStatusMessage className="py-4">
          <LoaderIcon className="size-4 opacity-70" size={16} />
          Searching requests…
        </SearchStatusMessage>
      ) : null}
      {query && !longEnough && nothingLocal ? (
        <SearchStatusMessage variant="placeholder">
          Type at least {minQueryLength} characters to search requests
        </SearchStatusMessage>
      ) : null}
      {longEnough && !isSearching && nothingLocal && requests.length === 0 ? (
        <SearchEmptyState title={`Nothing matches “${query}”`} />
      ) : null}
    </>
  );
}

/** The create-request window, opened from the "New request" command. */
function WorkspaceCreatePost({
  workspaceSlug,
  onClose,
}: {
  workspaceSlug: string;
  onClose: () => void;
}) {
  const { data: session } = useSession();

  return (
    <CreatePostModal
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      workspaceSlug={workspaceSlug}
      user={session?.user}
    />
  );
}

/** What the dashboard's search window adds on top of request search. */
export const workspaceCommands = {
  List: WorkspaceCommandList,
  CreatePost: WorkspaceCreatePost,
};

export type SearchCommands = typeof workspaceCommands;
