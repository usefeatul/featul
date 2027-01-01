"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { HelpImportUsage } from "@featul/api/help/import/usage";
import { client } from "@featul/api/client";
import { getPlanLimits } from "@featul/api/shared/plan";
import { Button } from "@featul/ui/components/button";
import { Input } from "@featul/ui/components/input";
import { Switch } from "@featul/ui/components/switch";
import { cn } from "@featul/ui/lib/utils";
import {
  ArticleIcon,
  DomainIcon,
  EyeIcon,
  GitHubIcon,
  SparklesIcon,
} from "@/components/global/icons";
import { WebsiteFavicon } from "@/components/wizard/WebsiteFavicon";
import { helpImportHref } from "@/components/help/import-url";
import {
  GithubRepoField,
  useGithubSetupToast,
} from "@/components/help/GithubRepoField";
import Pricing from "@/components/sidebar/pricing";
import { notion } from "@/components/requests/page/notion";
import { workspaceHost } from "@/config/domain";
import { expectOk } from "@/hooks/useHelpTree";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import { normalizePlan } from "@/lib/plan";
import { relativeTime } from "@/lib/time";
import { UsageTable } from "../billing/usage";
import {
  PropertyEmpty,
  PropertyList,
  PropertyRow,
  propertyInputClass,
  propertyTextClass,
} from "../global/properties";
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain";

type ImportStatus = {
  plan: string;
  usage: HelpImportUsage;
  counts: { collections: number; published: number; aiAnswers: number };
};

/** What the help center's drafting has used. The settings window loads it ahead of time too. */
export function helpImportStatusQuery(slug: string) {
  return {
    queryKey: ["help-import-status", slug],
    queryFn: async (): Promise<ImportStatus> => {
      const res = await client.help.importStatus.$get({ slug });
      await expectOk(res, "Couldn't load help center settings");
      return (await res.json()) as ImportStatus;
    },
  };
}

/*
 * Settings → Help Center (Paper "Settings · Workspace and Help Center options",
 * Help B with Switch 2): the settings as Notion page properties, the public
 * switch at the right edge of its row, then the plan's help limits in Billing's
 * usage table.
 */
export default function HelpCenterSection({
  slug,
  plan,
}: {
  slug: string;
  plan?: string;
}) {
  useGithubSetupToast();
  const plain = useSettingsPlain();
  const { data: settings, isVisible, setVisible } = useHelpSettings(slug);
  const { data } = useQuery<ImportStatus>(helpImportStatusQuery(slug));
  const usage = data?.usage;
  const [site, setSite] = React.useState("");
  const [repo, setRepo] = React.useState("");
  const [plansOpen, setPlansOpen] = React.useState(false);
  React.useEffect(() => {
    if (!usage) return;
    setSite((v) => v || usage.site || "");
    setRepo((v) => v || usage.repo || "");
  }, [usage]);

  const planKey = normalizePlan(data?.plan ?? plan ?? "free");
  const limits = getPlanLimits(planKey);
  const monthly = usage?.window === "month";
  const outOfScans = usage ? usage.remaining <= 0 : false;
  const canScan = !outOfScans && Boolean(site.trim() || repo.trim());
  const params: Record<string, string> = { start: "1" };
  if (site.trim()) params.site = site.trim();
  if (repo.trim()) params.repo = repo.trim();
  const helpHost = `${workspaceHost(slug)}/help`;

  const scanButton = canScan ? (
    <Button asChild size="sm">
      <Link href={helpImportHref(slug, params)}>Scan again</Link>
    </Button>
  ) : (
    <Button size="sm" disabled>
      Scan again
    </Button>
  );

  const content = (
    <div className={plainGroupsClass}>
      <PropertyList label="Help center settings">
        <PropertyRow
          icon={EyeIcon}
          label="Public"
          action={
            <Switch
              checked={isVisible}
              disabled={!settings}
              onCheckedChange={setVisible}
              aria-label="Show the help center on your public site"
            />
          }
        >
          {isVisible ? (
            <span className={cn("min-w-0 truncate", propertyTextClass)}>
              Anyone can read it at{" "}
              <a
                href={`https://${helpHost}`}
                target="_blank"
                rel="noreferrer"
                className={cn("font-mono text-[12.5px]", notion.link)}
              >
                {helpHost}
              </a>
            </span>
          ) : (
            <span className={cn("truncate text-sm leading-[18px]", notion.label)}>Only your team can see it</span>
          )}
        </PropertyRow>

        <PropertyRow icon={DomainIcon} label="Website">
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {site.trim() ? <WebsiteFavicon domain={site} className="size-4 shrink-0 rounded-sm" /> : null}
            <Input
              variant="plain"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              placeholder="Empty"
              aria-label="Website we read to draft articles"
              className={propertyInputClass}
            />
          </span>
        </PropertyRow>

        <PropertyRow icon={GitHubIcon} label="GitHub repo">
          <GithubRepoField workspaceSlug={slug} value={repo} onChange={setRepo} property />
        </PropertyRow>

        <PropertyRow icon={SparklesIcon} label="Last scan" action={scanButton}>
          <span className={cn("flex min-w-0 items-center gap-1.5", propertyTextClass)}>
            {usage?.lastImportAt ? (
              <span className="truncate">{relativeTime(new Date(usage.lastImportAt).toISOString())}</span>
            ) : (
              <PropertyEmpty>Never</PropertyEmpty>
            )}
            {outOfScans ? (
              <span className={cn("truncate", notion.faint)}>
                ·{" "}
                {monthly ? (
                  "scans reset on the 1st"
                ) : (
                  <>
                    setup scan used,{" "}
                    <button
                      type="button"
                      onClick={() => setPlansOpen(true)}
                      className="cursor-pointer font-medium text-[#2383E2] hover:underline dark:text-[#5B9FE8]"
                    >
                      upgrade
                    </button>{" "}
                    to scan again
                  </>
                )}
              </span>
            ) : null}
          </span>
        </PropertyRow>

        <PropertyRow icon={ArticleIcon} label="Per scan">
          <span className={cn("truncate text-sm leading-[18px]", notion.label)}>
            Up to {limits.helpImportMaxPages} pages · {limits.helpImportMaxArticles} drafts · never overwrites yours
          </span>
        </PropertyRow>
      </PropertyList>

      {data ? (
        <UsageTable
          plan={planKey}
          onUpgrade={() => setPlansOpen(true)}
          rows={(current, next) => [
            {
              label: monthly ? "Scans this month" : "Setup scan",
              used: data.usage.used,
              limit: data.usage.limit,
              next: next
                ? next.helpImportsPerMonth !== null
                  ? monthly
                    ? next.helpImportsPerMonth
                    : `${next.helpImportsPerMonth} a month`
                  : next.helpImportsTotal
                : undefined,
            },
            { label: "Help collections", used: data.counts.collections, limit: current.maxHelpCollections, next: next?.maxHelpCollections },
            { label: "Published help articles", used: data.counts.published, limit: current.maxHelpArticles, next: next?.maxHelpArticles },
            current.monthlyHelpAiAnswers > 0
              ? {
                  label: "Ask AI answers this month",
                  used: data.counts.aiAnswers,
                  limit: current.monthlyHelpAiAnswers,
                  next: next?.monthlyHelpAiAnswers,
                }
              : {
                  label: "Ask AI",
                  feature: true,
                  on: false,
                  next: next ? (next.monthlyHelpAiAnswers > 0 ? `${next.monthlyHelpAiAnswers} a month` : false) : undefined,
                },
            { label: "Help articles in the widget", feature: true, on: current.allowHelpWidget, next: next?.allowHelpWidget },
            { label: "Help center analytics", feature: true, on: current.allowHelpAnalytics, next: next?.allowHelpAnalytics },
          ]}
        />
      ) : null}

      <Pricing slug={slug} collapsed={false} plan={planKey} open={plansOpen} onOpenChange={setPlansOpen} />
    </div>
  );

  // The phone settings page gets the window's design too.
  if (plain) return content;
  return (
    <SettingsPlainContext.Provider value>
      <div data-settings-plain>{content}</div>
    </SettingsPlainContext.Provider>
  );
}
