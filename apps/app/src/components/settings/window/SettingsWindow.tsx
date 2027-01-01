"use client";

import { ActionTooltip } from "@/components/global/ActionTooltip";
import React from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@featul/ui/components/dialog";
import { cn } from "@featul/ui/lib/utils";
import { buildSettingsNavGroups } from "@/config/nav";
import { getSectionMeta, SECTIONS } from "@/config/sections";
import { loadSettingsWindow, type SettingsWindowData } from "@/lib/settings.actions";
import {
  SETTINGS_PARAM,
  canOpenSettingsWindow,
  closeSettingsWindow,
  openSettingsWindow,
  settingsSectionFromPath,
} from "@/lib/settings/window";
import SettingsServer from "@/components/settings/global/SettingsServer";
import AccountServer from "@/components/account/AccountServer";
import Appearance from "@/components/account/Appearance";
import { SettingsPlainContext } from "@/components/settings/global/plain";
import { apiKeysQuery } from "@/components/settings/developers/ApiKeys";
import { helpImportStatusQuery } from "@/components/settings/help/HelpCenter";
import { helpGithubStatusQuery } from "@/components/help/GithubRepoField";
import { notion } from "@/components/requests/page/notion";

const SECTION_KEYS = new Set(SECTIONS.map((s) => s.value));

/**
 * Settings as a window over whatever page you are on (Paper "Settings · Notion
 * options", 3b), kept in `?settings=` so a refresh or a shared link reopens it.
 * Settings links anywhere in the app open it instead of leaving the page, unless
 * the person picked full-page settings in Appearance.
 */
export default function SettingsWindow({
  slug,
  workspaceName,
  workspaceLogo,
}: {
  slug: string;
  workspaceName: string;
  workspaceLogo?: string | null;
}) {
  const searchParams = useSearchParams();
  const param = searchParams.get(SETTINGS_PARAM);
  const section = param && SECTION_KEYS.has(param) ? param : null;
  const queryClient = useQueryClient();
  // Every section's data loads once, in the background, well before the window
  // is opened, so opening it or moving between sections paints straight away.
  const [wanted, setWanted] = React.useState(false);
  const enabled = wanted || section !== null;
  const settings = useQuery({
    queryKey: settingsWindowKey(slug),
    queryFn: () => loadSettingsWindow(slug),
    enabled,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  React.useEffect(() => {
    if (wanted) return;
    if (!canOpenSettingsWindow()) return;
    const want = () => setWanted(true);
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(want, { timeout: 4000 })
      : window.setTimeout(want, 1500);
    // Pointing at a settings link loads it too, in case idle time never came.
    const onPointer = (event: PointerEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.href, window.location.href);
      if (settingsSectionFromPath(url.pathname, slug)) want();
    };
    document.addEventListener("pointerover", onPointer, { passive: true });
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      document.removeEventListener("pointerover", onPointer);
    };
  }, [slug, wanted]);

  // A few sections load their own lists: warm those too, once.
  React.useEffect(() => {
    if (!enabled) return;
    for (const query of [apiKeysQuery(slug), helpImportStatusQuery(slug), helpGithubStatusQuery(slug)]) {
      void queryClient.prefetchQuery(query as Parameters<typeof queryClient.prefetchQuery>[0]);
    }
  }, [enabled, slug, queryClient]);

  // The sections keep their own state from what loaded, so once the window
  // closes, load it again quietly: the next open shows what was just saved.
  const wasOpen = React.useRef(section !== null);
  React.useEffect(() => {
    if (wasOpen.current && section === null) {
      void queryClient.invalidateQueries({ queryKey: settingsWindowKey(slug) });
    }
    wasOpen.current = section !== null;
  }, [section, slug, queryClient]);

  // Catch settings links before Next follows them, so they open here.
  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const target = settingsSectionFromPath(url.pathname, slug);
      if (!target || !SECTION_KEYS.has(target) || !canOpenSettingsWindow()) return;
      event.preventDefault();
      event.stopPropagation();
      openSettingsWindow(target);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [slug]);

  return (
    <Dialog
      open={section !== null}
      onOpenChange={(open) => {
        if (!open) closeSettingsWindow();
      }}
      scaleBackground={false}
    >
      <DialogContent
        showCloseButton={false}
        fluid
        aria-describedby={undefined}
        // Focus the window itself, not the first rail item, so nothing shows a ring on open.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
        overlayClassName="backdrop-blur-none bg-black/25 dark:bg-black/55"
        className={cn(
          notion.font,
          "flex h-[min(720px,calc(100dvh-4rem))] w-[min(1080px,calc(100vw-4rem))] gap-0 overflow-hidden rounded-xl border-0 bg-background bg-none p-0",
          "shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_24px_64px_rgba(15,15,15,0.18)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07),0_24px_64px_rgba(0,0,0,0.6)]",
        )}
      >
        {section ? (
          <>
            <Rail slug={slug} section={section} workspaceName={workspaceName} workspaceLogo={workspaceLogo} />
            <Pane
              slug={slug}
              section={section}
              data={settings.data}
              isError={settings.isError && !settings.data}
              retry={() => void settings.refetch()}
              workspaceName={workspaceName}
              workspaceLogo={workspaceLogo}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Rail({
  slug,
  section,
  workspaceName,
  workspaceLogo,
}: {
  slug: string;
  section: string;
  workspaceName: string;
  workspaceLogo?: string | null;
}) {
  const groups = React.useMemo(() => buildSettingsNavGroups(slug), [slug]);
  return (
    <nav aria-label="Settings" className="flex w-60 shrink-0 flex-col overflow-y-auto bg-sidebar px-2 pt-3.5 pb-4">
      <div className="flex h-10 shrink-0 items-start gap-2 px-2 pt-1">
        {workspaceLogo ? (
          <img src={workspaceLogo} alt="" className="size-5 shrink-0 rounded-[5px] object-cover" />
        ) : (
          <span className="flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-primary text-[11px] font-bold text-white">
            {workspaceName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className={cn("truncate text-sm font-semibold", notion.text)}>{workspaceName} settings</span>
      </div>
      {groups.map((group, index) => (
        <div key={group.title} role="group" aria-label={group.title} className={cn("flex flex-col gap-px", index > 0 && "pt-3")}>
          <div className={cn("px-2 pb-1.5 text-xs font-semibold", notion.faint)}>{group.title}</div>
          {group.items.map((item) => {
            const key = item.href.split("/").pop() ?? "";
            const active = key === section;
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => openSettingsWindow(key)}
                className={cn(
                  "flex h-[29px] cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#2383e2]/40",
                  active ? cn("bg-sidebar-accent dark:bg-white/[0.07]", notion.text) : cn(notion.label, notion.hover),
                )}
              >
                <Icon className={cn("size-[17px] shrink-0", active ? notion.text : notion.icon)} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function settingsWindowKey(slug: string) {
  return ["settings-window", slug] as const;
}

function Pane({
  slug,
  section,
  data,
  isError,
  retry,
  workspaceName,
  workspaceLogo,
}: {
  slug: string;
  section: string;
  data: SettingsWindowData | undefined;
  isError: boolean;
  retry: () => void;
  workspaceName: string;
  workspaceLogo?: string | null;
}) {
  const meta = getSectionMeta(section);
  // Workspace opens like a Notion page about the workspace: its logo and name as the title.
  const workspacePage = section === "workspace";

  return (
    <div className="relative min-w-0 flex-1 overflow-y-auto">
      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1">
        <ActionTooltip label="Close">
          <button
            type="button"
            aria-label="Close settings"
            onClick={closeSettingsWindow}
            className={cn("flex size-7 cursor-pointer items-center justify-center rounded-md", notion.icon, notion.hover)}
          >
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        </ActionTooltip>
      </div>
      <div data-settings-plain className="mx-auto w-full max-w-[720px] px-10 pt-11 pb-16">
        <div className={cn("pb-7", workspacePage && "flex items-center gap-3.5 pb-6")}>
          {workspacePage ? (
            workspaceLogo ? (
              <img src={workspaceLogo} alt="" className="size-[52px] shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="flex size-[52px] shrink-0 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-white">
                {workspaceName.slice(0, 1).toUpperCase()}
              </span>
            )
          ) : null}
          <div className="min-w-0">
            <DialogTitle className={cn("truncate text-[26px] leading-8 font-bold tracking-[-0.02em]", notion.text)}>
              {workspacePage ? workspaceName : meta.label}
            </DialogTitle>
            <DialogDescription className={cn("mt-1.5 text-sm", notion.label, workspacePage && "mt-1")}>
              {workspacePage ? "Workspace settings" : meta.desc}
            </DialogDescription>
          </div>
        </div>
        {section === "appearance" ? (
          <SettingsPlainContext.Provider value>
            <Appearance />
          </SettingsPlainContext.Provider>
        ) : data ? (
          <SettingsPlainContext.Provider value>
            <SectionBody slug={slug} section={section} data={data} />
          </SettingsPlainContext.Provider>
        ) : isError ? (
          <div className={cn("flex flex-col items-start gap-2 py-6 text-sm", notion.label)}>
            This section couldn&apos;t load.
            <button type="button" onClick={retry} className={cn("cursor-pointer font-medium", notion.text, notion.link)}>
              Try again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SectionBody({
  slug,
  section,
  data,
}: {
  slug: string;
  section: string;
  data: SettingsWindowData;
}) {
  if (section === "account") {
    const { account } = data;
    return (
      <AccountServer
        initialUser={account.user}
        twoFactorEnabled={account.twoFactorEnabled}
        initialSessions={account.sessions}
        initialAccounts={account.accounts}
        initialPasskeys={account.passkeys}
      />
    );
  }
  return <SettingsServer slug={slug} selectedSection={section} {...data.workspace} />;
}
