"use client";

import { raisedSurfaceClass } from "@featul/ui/lib/overlay";
import { sidebarActionRowClassName, sidebarRowIconClassName } from "@/components/sidebar/styles";
import { ShortcutKey } from "./keys";

import React from "react";
import { useRouter } from "next/navigation";
import {
  canOpenSettingsWindow,
  openSettingsWindow,
  settingsSectionFromPath,
} from "@/lib/settings/window";
import {
  ArrowBigUp,
  SearchIcon,
  CommentsIcon,
  LoaderIcon,
} from "@/components/global/icons";

import { Button } from "@featul/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@featul/ui/components/tooltip";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from "@featul/ui/components/command";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@featul/ui/lib/utils";
import { filterToolbarButtonClass } from "@/utils/filter/toolbar";
import StatusIcon from "@/components/requests/StatusIcon";
import { requestBadgeClass } from "@/components/requests/styles";
import BoardDot from "@/components/global/BoardDot";
import {
  HighlightMatch,
  SearchEmptyState,
  SearchStatusMessage,
} from "./search/shared";
import type { SearchCommands } from "./search/WorkspaceCommands";

export type WorkspaceSearchResult = {
  id: string;
  title: string;
  slug: string;
  upvotes?: number;
  commentCount?: number;
  roadmapStatus?: string | null;
  boardName?: string | null;
  boardSlug?: string;
};

type WorkspaceSearchActionProps = {
  workspaceSlug: string;
  currentSearch: string;
  className?: string;
  buttonVariant: "card" | "nav" | "ghost";
  placeholder?: string;
  showLabel?: boolean;
  showShortcut?: boolean;
  showNoResults?: boolean;
  compact?: boolean;
  /** A labelled sidebar row, with the shortcut at its end. */
  row?: boolean;
  publicOnly?: boolean;
  /** Turns the window into a command list with pages. Left off on public boards. */
  commands?: SearchCommands;
  /** Called after the command list sends you somewhere, e.g. to close a drawer. */
  onNavigate?: () => void;
  onSearchSubmit: (value: string) => void;
  onResultSelect: (result: WorkspaceSearchResult) => void;
  onClearSearch?: () => void;
};

const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 150;

function SearchResultItem({
  result,
  query,
}: {
  result: WorkspaceSearchResult;
  query: string;
}) {
  const status = result.roadmapStatus || "pending";

  return (
    <>
      <StatusIcon
        status={status}
        className="size-4 shrink-0 text-foreground/80"
      />
      <p
        className="min-w-0 flex-1 truncate text-sm font-medium leading-5 text-foreground"
        title={result.title}
      >
        <HighlightMatch text={result.title} query={query} />
      </p>
      <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
        <span
          className={cn(requestBadgeClass, "gap-1 text-muted-foreground/70")}
          title={`${result.upvotes ?? 0} upvotes`}
        >
          <ArrowBigUp className="size-3" aria-hidden />
          <span>{result.upvotes ?? 0}</span>
        </span>
        <span
          className={cn(requestBadgeClass, "gap-1 text-muted-foreground/70")}
          title={`${result.commentCount ?? 0} comments`}
        >
          <CommentsIcon className="size-3" aria-hidden />
          <span>{result.commentCount ?? 0}</span>
        </span>
        {result.boardName ? (
          <span
            className={cn(requestBadgeClass, "hidden max-w-20 sm:inline-flex")}
            title={result.boardName}
          >
            <BoardDot boardSlug={result.boardSlug} />
            <span className="truncate uppercase tracking-wide">
              {result.boardName}
            </span>
          </span>
        ) : null}
      </div>
    </>
  );
}

function useIsMac() {
  const [isMac, setIsMac] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  return isMac;
}

function KeyboardHint({
  keys,
  label,
}: {
  keys: React.ReactNode;
  label: string;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[7px] border border-border bg-muted px-[7px] font-heading text-[11px] leading-none text-foreground">
        {keys}
      </kbd>
      <span>{label}</span>
    </span>
  );
}

export function WorkspaceSearchAction({
  workspaceSlug,
  currentSearch,
  className = "",
  buttonVariant,
  placeholder = "Search requests…",
  showLabel = false,
  showShortcut = false,
  showNoResults = false,
  compact = false,
  row = false,
  publicOnly = false,
  commands,
  onNavigate,
  onSearchSubmit,
  onResultSelect,
  onClearSearch,
}: WorkspaceSearchActionProps) {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState(currentSearch);
  const [createPostOpen, setCreatePostOpen] = React.useState(false);
  const router = useRouter();
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const debouncedQuery = useDebounce(value.trim(), DEBOUNCE_MS);

  React.useEffect(() => {
    setValue(currentSearch);
  }, [currentSearch]);

  React.useEffect(() => {
    const isEditableElement = (element: HTMLElement | null) => {
      if (!element) return false;
      const role = element.getAttribute("role") || "";
      const tag = element.tagName;
      return (
        role === "textbox" ||
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        element.isContentEditable
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.shiftKey) return;

      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
      if (key !== "k") return;

      const usesPlatformModifier =
        (event.metaKey && !event.ctrlKey) || (event.ctrlKey && !event.metaKey);
      if (!usesPlatformModifier) return;

      const target = event.target instanceof HTMLElement ? event.target : null;
      const activeElement =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      if (isEditableElement(target) || isEditableElement(activeElement)) return;

      if (!buttonRef.current?.getClientRects().length) return;

      event.preventDefault();
      setOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      const input = document.querySelector(
        '[data-slot="command-input"]',
      ) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    });
  }, [open]);

  const hasQuery =
    value.trim().length >= MIN_QUERY_LENGTH &&
    debouncedQuery.length >= MIN_QUERY_LENGTH;
  const isDebouncing = value.trim() !== debouncedQuery;

  const { data: results = [], isFetching } = useQuery({
    queryKey: ["search", workspaceSlug, debouncedQuery, publicOnly],
    enabled: open && hasQuery,
    queryFn: async () => {
      const res = await client.board.searchPostsByWorkspaceSlug.$get({
        slug: workspaceSlug,
        q: debouncedQuery,
        publicOnly,
      });
      const data = await res.json();
      return (data?.posts || []) as WorkspaceSearchResult[];
    },
    staleTime: 10_000,
  });

  const isSearching =
    value.trim().length >= MIN_QUERY_LENGTH && (isDebouncing || isFetching);
  const trimmedValue = value.trim();
  const canSubmit = trimmedValue.length >= MIN_QUERY_LENGTH;
  const canClear = trimmedValue.length > 0 || currentSearch.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setOpen(false);
    onSearchSubmit(trimmedValue);
  };

  const handleClear = () => {
    setValue("");
    setOpen(false);
    if (currentSearch) {
      onClearSearch?.();
    } else if (onClearSearch) {
      onClearSearch();
    } else {
      onSearchSubmit("");
    }
  };

  const goTo = (href: string, external?: boolean) => {
    handleOpenChange(false);
    const section = external ? null : settingsSectionFromPath(href, workspaceSlug);
    if (external) {
      window.open(href, "_blank", "noopener,noreferrer");
    } else if (section && canOpenSettingsWindow()) {
      // Settings open as the window over the current page; only phones go to the page.
      openSettingsWindow(section);
    } else {
      router.push(href);
    }
    onNavigate?.();
  };

  const openResult = (result: WorkspaceSearchResult) => {
    setOpen(false);
    onResultSelect(result);
    onNavigate?.();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setValue(currentSearch);
    }
  };

  const isMac = useIsMac();
  const platformKey = isMac ? "⌘" : "Ctrl";
  const searchLabel = isMac === null ? "Search" : `Search (${platformKey}K)`;
  const enterKey = isMac ? "Return" : "Enter";
  const escKey = "Esc";
  const isSearchActive = Boolean(currentSearch.trim());
  // Name the button on hover whenever it shows only the icon.
  const iconOnly = compact || (!row && !showLabel);

  return (
    <>
      <Tooltip open={iconOnly && !open ? undefined : false}>
        <TooltipTrigger asChild>
          {row ? (
            <button
              ref={buttonRef}
              type="button"
              aria-label={searchLabel}
              className={cn(sidebarActionRowClassName, className)}
              onClick={() => setOpen(true)}
            >
              <SearchIcon aria-hidden className={sidebarRowIconClassName} size={16} />
              <span className="min-w-0 flex-1 truncate">{currentSearch || "Search"}</span>
              <span aria-hidden className={cn("text-xs text-muted-foreground/70", isMac === null && "invisible")}>
                {isMac ? "⌘K" : "Ctrl K"}
              </span>
            </button>
          ) : <Button
            ref={buttonRef}
            type="button"
            variant={buttonVariant}
            size="icon-sm"
            aria-label={searchLabel}
            title={iconOnly ? undefined : searchLabel}
            aria-pressed={isSearchActive}
            className={cn(
              !compact &&
                cn(
                  raisedSurfaceClass,
                  "hover:brightness-[0.98] dark:hover:brightness-125",
                ),
              filterToolbarButtonClass(isSearchActive && !compact),
              compact &&
                "group border-0 bg-transparent text-neutral-400 shadow-none ring-0 before:hidden hover:bg-muted/60 hover:text-primary dark:bg-transparent dark:text-neutral-300 dark:hover:bg-white/[0.05] dark:hover:text-primary",
              className,
            )}
            onClick={() => setOpen(true)}
          >
            <SearchIcon
              className={cn(
                "size-4",
                compact && "size-5 transition-colors duration-200",
              )}
              size={compact ? 20 : 16}
            />
            {showLabel ? (
              <span
                className={cn(
                  "min-w-0 truncate text-left font-normal",
                  currentSearch ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {currentSearch || placeholder}
              </span>
            ) : null}
            {showShortcut ? (
              <span
                aria-hidden="true"
                className={cn(
                  "ml-auto inline-flex shrink-0 items-center gap-1",
                  isMac === null && "invisible",
                )}
              >
                {[platformKey, "K"].map((key) => (
                  <ShortcutKey key={key}>
                    {key}
                  </ShortcutKey>
                ))}
              </span>
            ) : null}
          </Button>}
        </TooltipTrigger>
        <TooltipContent
          side={compact ? "right" : "bottom"}
          sideOffset={compact ? 10 : 6}
          className="flex items-center gap-2 text-xs"
        >
          <span>Search</span>
          <span
            className={cn(
              "flex items-center gap-1",
              isMac === null && "invisible",
            )}
            aria-hidden="true"
          >
            <ShortcutKey>{platformKey}</ShortcutKey>
            <ShortcutKey>K</ShortcutKey>
          </span>
        </TooltipContent>
      </Tooltip>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Search"
        shouldFilter={false}
        contentClassName={commands ? "p-0" : "px-0"}
        width="search"
        icon={<SearchIcon className="size-3.5 opacity-80" />}
        footer={
          <div
            className={cn(
              "flex items-center justify-between border-t border-foreground/10 bg-shell py-2.5 text-sm text-muted-foreground",
              commands ? "px-5" : "px-4",
            )}
          >
            <span className="min-w-0 truncate">
              {currentSearch ? (
                <>
                  Filtering by &ldquo;
                  <span className="font-heading">{currentSearch}</span>
                  &rdquo;
                </>
              ) : commands ? (
                "Requests, pages and settings"
              ) : (
                "Search by title or content"
              )}
            </span>
            <div className="flex items-center gap-3">
              {commands ? (
                <>
                  {currentSearch ? (
                    <KeyboardHint keys={escKey} label="Clear" />
                  ) : (
                    <KeyboardHint
                      keys={
                        <span className="flex gap-1.5">
                          <span>↑</span>
                          <span>↓</span>
                        </span>
                      }
                      label="Move"
                    />
                  )}
                  <KeyboardHint keys={enterKey} label="Open" />
                </>
              ) : (
                <>
                  <KeyboardHint keys={enterKey} label="Filter" />
                  {canClear ? <KeyboardHint keys={escKey} label="Clear" /> : null}
                </>
              )}
            </div>
          </div>
        }
      >
        <CommandInput
          value={value}
          onValueChange={setValue}
          placeholder={commands ? "Search or jump to…" : placeholder}
          aria-label={commands ? "Search or jump to" : placeholder}
          showIcon={false}
          wrapperClassName={
            commands ? "h-11 border-b border-border/60 px-5" : "px-4"
          }
          className="px-0 text-sm"
          onKeyDown={(event) => {
            // In the command list, Return opens the highlighted row instead.
            if (event.key === "Enter" && !commands) {
              event.preventDefault();
              handleSubmit();
            }
            // There, Esc only clears a filter that is on; otherwise it closes.
            const clearable = commands ? Boolean(currentSearch) : canClear;
            if (event.key === "Escape" && clearable) {
              event.preventDefault();
              handleClear();
            }
          }}
        />
        {commands ? (
          // The vertical space sits outside the scroller, so a highlighted row never
          // touches the footer, even when the list is scrolled.
          <div className="py-1.5">
            <CommandList className="scrollbar-hide max-h-[min(55vh,420px)] px-2.5">
              <commands.List
                workspaceSlug={workspaceSlug}
                query={trimmedValue}
                searchedQuery={debouncedQuery}
                results={results}
                isSearching={isSearching}
                minQueryLength={MIN_QUERY_LENGTH}
                isMac={isMac !== false}
                onNavigate={goTo}
                onCreatePost={() => {
                  handleOpenChange(false);
                  setCreatePostOpen(true);
                }}
                onOpenResult={openResult}
                onSearchAll={handleSubmit}
              />
            </CommandList>
          </div>
        ) : (
          <CommandList className="scrollbar-hide max-h-[min(55vh,400px)]">
            <CommandEmpty />
            {!hasQuery && !isSearching ? (
              <SearchStatusMessage variant="placeholder">
                Type at least {MIN_QUERY_LENGTH} characters to search posts
              </SearchStatusMessage>
            ) : null}
            {isSearching ? (
              <SearchStatusMessage>
                <LoaderIcon className="size-4 opacity-70" size={16} />
                Searching…
              </SearchStatusMessage>
            ) : null}
            {!isSearching && hasQuery && results.length > 0 ? (
              <CommandGroup className="py-1">
                {results.map((result) => (
                  <CommandItem
                    key={result.id}
                    value={`${result.title} ${result.boardName || ""}`}
                    onSelect={() => openResult(result)}
                    className="row-highlight my-0 min-h-10 items-center gap-3 rounded-none border-t border-border/40 first:border-t-0 dark:border-white/6 px-6 py-2 hover:bg-transparent aria-selected:bg-transparent hover:text-foreground aria-selected:text-foreground hover:before:bg-muted/50 aria-selected:before:bg-muted/50 dark:hover:before:bg-white/[0.04] dark:aria-selected:before:bg-white/[0.04]"
                  >
                    <SearchResultItem result={result} query={debouncedQuery} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {!isSearching && hasQuery && results.length === 0 && showNoResults ? (
              <SearchEmptyState
                title={`No posts match “${debouncedQuery}”`}
              />
            ) : null}
            {canSubmit && !isSearching ? (
              <>
                {hasQuery && results.length > 0 ? (
                  <CommandSeparator className="mx-0 bg-foreground/10" />
                ) : null}
                <CommandGroup className="px-2">
                  <CommandItem onSelect={handleSubmit} className="text-primary">
                    <SearchIcon className="size-3.5 opacity-70" size={14} />
                    <span>View all results for &ldquo;{trimmedValue}&rdquo;</span>
                    <CommandShortcut>{enterKey}</CommandShortcut>
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        )}
      </CommandDialog>
      {commands && createPostOpen ? (
        <commands.CreatePost
          workspaceSlug={workspaceSlug}
          onClose={() => setCreatePostOpen(false)}
        />
      ) : null}
    </>
  );
}
