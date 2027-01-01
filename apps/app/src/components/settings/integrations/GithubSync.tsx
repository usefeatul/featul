"use client";

import { DotsIcon } from "@/components/requests/page/icons";

import React from "react";
import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { Switch } from "@featul/ui/components/switch";
import { BoltIcon, GitHubIcon, IssueClosedIcon, IssueOpenIcon, TagIcon } from "@/components/global/icons";
import { StatusTag, Tag } from "@/components/global/peek/blocks";
import StatusIcon from "@/components/requests/StatusIcon";
import { useGithubSetupToast } from "@/components/help/GithubRepoField";
import SectionCard from "../global/SectionCard";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion, notionChip } from "@/components/requests/page/notion";
import {
  PropertyEmpty,
  PropertyList,
  PropertyMuted,
  PropertyRow,
  propertyActionClass,
  propertyTextClass,
} from "../global/properties";
import { PlainEmptyTable } from "../global/empty";
import { PlainTable, plainRowActionsClass, plainTableRowClass } from "../global/plain";
import { SentencePicker, SentenceText } from "./row";

type Settings = {
  autoStatus: boolean;
  openStatus: "review" | "planned";
  progressLabels: string[];
};

type GithubSettings = {
  configured: boolean;
  connected: boolean;
  accountLogin: string | null;
  settings: Settings;
};

type IssueLink = {
  id: string;
  repoFullName: string;
  issueNumber: number;
  url: string;
  state: "open" | "closed";
  stateReason: string | null;
  postTitle: string;
  postSlug: string;
  roadmapStatus: string | null;
};

const DOCS_URL = "https://featul.com/docs/developers/github-issues";

function stateDotClass(link: Pick<IssueLink, "state" | "stateReason">) {
  if (link.state === "open") return "bg-emerald-500";
  return link.stateReason === "not_planned" || link.stateReason === "duplicate"
    ? "bg-zinc-400"
    : "bg-violet-500";
}

/** Requests linked from GitHub issue descriptions, with a way to unlink them. */
type LinksPage = {
  links: IssueLink[];
  total: number;
  nextOffset: number | null;
};
type SyncSummary = {
  repos: number;
  issues: number;
  linked: number;
  updated: number;
  unlinked: number;
  truncated: string[];
  failed: string[];
};

function syncMessage(summary: SyncSummary) {
  const changes = [
    summary.linked && `${summary.linked} linked`,
    summary.updated &&
      `${summary.updated} status${summary.updated === 1 ? "" : "es"} updated`,
    summary.unlinked && `${summary.unlinked} unlinked`,
  ].filter(Boolean);
  const read = `Read ${summary.issues.toLocaleString()} issue${summary.issues === 1 ? "" : "s"}`;
  return changes.length
    ? `${read}: ${changes.join(", ")}`
    : `${read}. Everything was up to date.`;
}

/** Requests linked from GitHub issues, a page at a time. GitHub's row reads the total from it too. */
function useGithubLinks(slug: string, enabled = true) {
  return useInfiniteQuery<LinksPage>({
    queryKey: ["github-links", slug],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await client.github.links.$get({
        slug,
        offset: Number(pageParam),
      });
      if (!res.ok) return { links: [], total: 0, nextOffset: null };
      return (await res.json()) as LinksPage;
    },
    getNextPageParam: (page) => page.nextOffset ?? undefined,
    staleTime: 30_000,
    enabled,
  });
}

function LinkedIssues({ slug, allowed }: { slug: string; allowed: boolean }) {
  const {
    data,
    isLoading,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGithubLinks(slug);
  const links = data?.pages.flatMap((page) => page.links) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const [menuId, setMenuId] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await client.github.sync.$post({ slug });
      if (!res.ok)
        throw new Error(await readError(res, "Couldn't sync with GitHub"));
      const summary = (await res.json()) as SyncSummary;
      toast.success(syncMessage(summary));
      if (summary.truncated.length > 0) {
        toast.info(
          `Only the newest issues were read in ${summary.truncated.join(", ")}.`,
        );
      }
      if (summary.failed.length > 0) {
        toast.error(
          `Couldn't read issues in ${summary.failed.join(", ")}. Check that the Featul GitHub App still has access, then reconnect GitHub.`,
        );
      }
      await refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't sync with GitHub",
      );
    } finally {
      setSyncing(false);
    }
  };

  const unlink = async (link: IssueLink) => {
    setMenuId(null);
    const res = await client.github.unlink.$post({ slug, linkId: link.id });
    if (!res.ok) {
      toast.error(await readError(res, "Couldn't unlink the issue"));
      return;
    }
    toast.success("Unlinked");
    await refetch();
  };

  return (
    <SectionCard
      title="Linked issues"
      meta={total > 0 ? total.toLocaleString() : undefined}
      description="Paste a request's link into a GitHub issue description to link them. The request then follows the issue's status."
      action={
        <Button type="button" variant="outline" disabled={syncing || !allowed} onClick={sync}>
          {syncing ? "Syncing…" : "Sync"}
        </Button>
      }
    >
      {links.length === 0 && !isLoading ? (
        <PlainEmptyTable
          kind="issue"
          label="Linked issues"
          head={
            <>
              <span className="flex-1">Request</span>
              <span className="w-36 shrink-0">Issue</span>
              <span aria-hidden className="w-7 shrink-0" />
            </>
          }
          title="No linked issues"
          line="Issues that link a request show up here."
          action={{ label: "How it works", href: DOCS_URL, external: true }}
        />
      ) : (
      <PlainTable
        label="Linked issues"
        head={
          <>
            <span className="flex-1">Request</span>
            <span className="w-36 shrink-0">Issue</span>
            <span aria-hidden className="w-7 shrink-0" />
          </>
        }
        footer={
          hasNextPage ? (
            <button
              type="button"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
              className={cn("cursor-pointer text-left text-[13px]", notion.faint, "hover:text-[#37352F] dark:hover:text-[#E6E6E6]")}
            >
              {isFetchingNextPage ? "Loading…" : "Load more"}
            </button>
          ) : null
        }
      >
        {links.map((link) => (
          <div key={link.id} role="row" className={plainTableRowClass}>
            <Link
              role="cell"
              href={`/workspaces/${slug}/requests/${link.postSlug}`}
              className="flex min-w-0 flex-1 items-center gap-2 hover:underline"
            >
              <StatusIcon status={link.roadmapStatus || "pending"} className="size-3.5 shrink-0" />
              <span className="truncate font-medium">{link.postTitle}</span>
            </Link>
            <a
              role="cell"
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className={cn("inline-flex w-36 shrink-0 items-center gap-1.5 truncate whitespace-nowrap text-xs hover:underline", notion.label)}
            >
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${stateDotClass(link)}`} />
              {link.repoFullName.split("/")[1]}#{link.issueNumber}
            </a>
            <div role="cell" className={cn("w-7 justify-end", plainRowActionsClass)}>
              <Popover open={menuId === link.id} onOpenChange={(open) => setMenuId(open ? link.id : null)}>
                <ActionTooltip label="More actions">
                  <PopoverTrigger asChild>
                    <Button type="button" variant="nav" size="icon-sm" aria-label={`Actions for ${link.postTitle}`}>
                      <DotsIcon className="size-4" />
                    </Button>
                  </PopoverTrigger>
                </ActionTooltip>
                <PopoverContent list align="end" className="min-w-0 w-fit">
                  <PopoverList>
                    <PopoverListItem role="menuitem" onClick={() => void unlink(link)}>
                      <span className="text-sm text-red-500">Unlink</span>
                    </PopoverListItem>
                  </PopoverList>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        ))}
      </PlainTable>
      )}
    </SectionCard>
  );
}

async function readError(
  res: { json: () => Promise<unknown> },
  fallback: string,
) {
  const body = (await res.json().catch(() => null)) as {
    message?: string;
  } | null;
  return body?.message || fallback;
}

/** Answers the GitHub setup redirect. In the window both parts of GitHubSync render, so only one mounts this. */
function GithubSetupToast() {
  useGithubSetupToast();
  return null;
}

/** GitHub's connection and sync settings, with what changes them. Each caller keeps its own busy state. */
export function useGithubSync(slug: string) {
  const { data, refetch } = useQuery<GithubSettings | null>({
    queryKey: ["github-sync-settings", slug],
    queryFn: async () => {
      const res = await client.github.settings.$get({ slug });
      if (!res.ok) return null;
      return (await res.json()) as GithubSettings;
    },
    staleTime: 30_000,
  });

  const [draft, setDraft] = React.useState<Settings | null>(null);
  const [busy, setBusy] = React.useState<
    null | "connect" | "save" | "disconnect"
  >(null);
  const settings = draft ?? data?.settings ?? null;

  const connect = async () => {
    setBusy("connect");
    try {
      const back = new URL(window.location.href);
      back.searchParams.delete("github");
      const res = await client.help.githubConnectUrl.$post({
        slug,
        returnTo: `${back.pathname}${back.search}`,
      });
      if (!res.ok)
        throw new Error(
          await readError(res, "Couldn't start the GitHub connection"),
        );
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't start the GitHub connection",
      );
      setBusy(null);
    }
  };

  const disconnect = async () => {
    setBusy("disconnect");
    try {
      const res = await client.help.githubDisconnect.$post({ slug });
      if (!res.ok)
        throw new Error(await readError(res, "Couldn't disconnect GitHub"));
      toast.success("GitHub disconnected");
      await refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't disconnect GitHub",
      );
    } finally {
      setBusy(null);
    }
  };

  const connected = Boolean(data?.connected);

  /** Every change saves at once, with the switch or picker showing it straight away. */
  const saveNow = async (patch: Partial<Settings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setDraft(next);
    setBusy("save");
    try {
      const res = await client.github.settingsUpdate.$post({ slug, ...next });
      if (!res.ok)
        throw new Error(await readError(res, "Couldn't save GitHub settings"));
      await refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save GitHub settings",
      );
    } finally {
      setDraft(null);
      setBusy(null);
    }
  };

  return { data, settings, connected, busy, connect, disconnect, saveNow };
}

/**
 * GitHub in Integrations (Paper "Settings · Integrations options", 4 · By event):
 * "events" is "When a GitHub issue changes", with the rules as properties, or a
 * Connect row before GitHub is linked; "settings" is the linked issues table.
 */
export default function GithubSync({
  slug,
  allowed,
  part,
}: {
  slug: string;
  allowed: boolean;
  part: "events" | "settings";
}) {
  const { data, settings, connected, busy, connect, saveNow } = useGithubSync(slug);

  if (part === "events") {
    if (!connected || !settings) {
      const unavailable = allowed && data && !data.configured;
      return (
        <>
          <GithubSetupToast />
          <SectionCard title="When a GitHub issue changes" description="Connect GitHub and linked requests follow their issue.">
            <PropertyList label="GitHub">
              <PropertyRow
                icon={GitHubIcon}
                label="GitHub"
                action={
                  !allowed ? (
                    <ConnectAction href={`/workspaces/${slug}/settings/billing`}>Upgrade</ConnectAction>
                  ) : unavailable ? (
                    <ActionTooltip label="GitHub isn't set up on this server">
                      <span>
                        <ConnectAction disabled>Connect</ConnectAction>
                      </span>
                    </ActionTooltip>
                  ) : (
                    <ConnectAction onClick={() => void connect()} disabled={!data?.configured || busy !== null}>
                      {busy === "connect" ? "Connecting…" : "Connect"}
                    </ConnectAction>
                  )
                }
              >
                <PropertyEmpty />
              </PropertyRow>
            </PropertyList>
          </SectionCard>
        </>
      );
    }
    const paused = !settings.autoStatus;
    const rule = cn("flex min-w-0 flex-wrap items-center gap-1.5", propertyTextClass, paused && "opacity-50");
    return (
      <>
        <GithubSetupToast />
        <SectionCard
          title="When a GitHub issue changes"
          description={
            <>
              Linked requests follow their issue. Connected as{" "}
              <span className={notion.text}>{data?.accountLogin ?? "GitHub"}</span>
              <LinkedCount slug={slug} />.
            </>
          }
        >
          <PropertyList label="How GitHub moves requests">
            <PropertyRow
              icon={BoltIcon}
              label="Sync status"
              action={
                <Switch
                  checked={settings.autoStatus}
                  disabled={busy !== null}
                  onCheckedChange={(checked) => void saveNow({ autoStatus: checked })}
                  aria-label="Update roadmap status from GitHub"
                />
              }
            >
              {paused ? (
                <PropertyMuted>Paused, requests keep their status</PropertyMuted>
              ) : (
                <span className={cn("truncate", propertyTextClass)}>Requests move when their issue does</span>
              )}
            </PropertyRow>
            <PropertyRow icon={IssueOpenIcon} label="Issue opened">
              <span className={rule}>
                <span className={notion.label}>Moves to</span>
                <SentencePicker
                  label="Status for open issues"
                  value={settings.openStatus}
                  options={[
                    { key: "planned", label: "Planned" },
                    { key: "review", label: "Review" },
                  ]}
                  disabled={busy !== null || paused}
                  onPick={(openStatus) => void saveNow({ openStatus })}
                  className={chipButtonClass}
                >
                  <StatusTag status={settings.openStatus} />
                </SentencePicker>
              </span>
            </PropertyRow>
            <PropertyRow icon={TagIcon} label="Labelled">
              <span className={rule}>
                <SentenceText
                  label="In progress labels"
                  value={settings.progressLabels.join(", ")}
                  placeholder="any label you name"
                  help="Open issues with any of these labels are In progress. Separate with commas."
                  disabled={busy !== null || paused}
                  onSave={(text) =>
                    void saveNow({
                      progressLabels: text
                        .split(",")
                        .map((label) => label.trim())
                        .filter(Boolean),
                    })
                  }
                  className={chipButtonClass}
                >
                  {settings.progressLabels.length > 0 ? (
                    <span className="flex flex-wrap items-center gap-1.5">
                      {settings.progressLabels.map((label) => (
                        <Tag key={label} className={notionChip.gray.chip}>
                          {label}
                        </Tag>
                      ))}
                    </span>
                  ) : (
                    <PropertyEmpty>Add a label</PropertyEmpty>
                  )}
                </SentenceText>
                <span className={notion.label}>moves to</span>
                <StatusTag status="progress" />
              </span>
            </PropertyRow>
            <PropertyRow icon={IssueClosedIcon} label="Issue closed">
              <span className={rule}>
                <span className={notion.label}>Moves to</span>
                <StatusTag status="completed" />
                <span className={notion.faint}>or Closed if not planned</span>
              </span>
            </PropertyRow>
          </PropertyList>
        </SectionCard>
      </>
    );
  }

  if (!connected || !settings) return null;
  // Linked issues follow as their own table.
  return <LinkedIssues slug={slug} allowed={allowed} />;
}

/** A chip you can click to change, lighting up on hover like a Notion property value. */
const chipButtonClass = cn(
  "-mx-1 inline-flex min-h-[26px] cursor-pointer items-center rounded-[4px] px-1 transition-colors disabled:cursor-default",
  notion.hover,
);

/** Connect, or Upgrade on a plan without integrations, in link blue at a row's right edge. */
export function ConnectAction({
  children,
  onClick,
  href,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}) {
  const className = cn(propertyActionClass, "text-[#2383E2] hover:text-[#2383E2] hover:underline dark:text-[#5B9FE8] dark:hover:text-[#5B9FE8]");
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {children}
    </button>
  );
}

/** " · 12 linked issues" after the account, once any are linked. */
function LinkedCount({ slug }: { slug: string }) {
  const { data } = useGithubLinks(slug);
  const total = data?.pages[0]?.total ?? 0;
  if (total === 0) return null;
  return (
    <span className={notion.faint}>
      {" "}
      · {total.toLocaleString()} linked issue{total === 1 ? "" : "s"}
    </span>
  );
}
