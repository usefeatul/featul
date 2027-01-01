"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { HelpImportUsage } from "@featul/api/help/import/usage";
import { client } from "@featul/api/client";
import { getPlanLimits } from "@featul/api/shared/plan";
import { Button } from "@featul/ui/components/button";
import { Input, InputGroup } from "@featul/ui/components/input";
import {
  AnalyticsIcon,
  ArticleIcon,
  BookIcon,
  PanelIcon,
  SparklesIcon,
} from "@/components/global/icons";
import { WebsiteFavicon } from "@/components/wizard/WebsiteFavicon";
import { helpImportHref } from "@/components/help/import-url";
import {
  GithubRepoField,
  useGithubSetupToast,
} from "@/components/help/GithubRepoField";
import { expectOk } from "@/hooks/useHelpTree";
import { relativeTime } from "@/lib/time";
import { PlainFeatureRow, PlainUsageList, UsageMeter } from "../billing/usage";
import SectionCard from "../global/SectionCard";
import SettingRow from "../global/row";
import { plainGroupsClass, useSettingsPlain } from "../global/plain";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import HelpVisibility from "./HelpVisibility";

type ImportStatus = {
  plan: string;
  usage: HelpImportUsage;
  counts: { collections: number; published: number; aiAnswers: number };
};

/** Settings → Help Center: scan sources and allowance, plus usage against the plan's help limits. */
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

export default function HelpCenterSection({
  slug,
  plan,
}: {
  slug: string;
  plan?: string;
}) {
  useGithubSetupToast();
  const plain = useSettingsPlain();
  const { data } = useQuery<ImportStatus>(helpImportStatusQuery(slug));
  const usage = data?.usage;
  const [site, setSite] = React.useState("");
  const [repo, setRepo] = React.useState("");
  React.useEffect(() => {
    if (!usage) return;
    setSite((v) => v || usage.site || "");
    setRepo((v) => v || usage.repo || "");
  }, [usage]);

  const limits = getPlanLimits(data?.plan ?? plan ?? "free");
  const monthly = usage?.window === "month";
  const outOfScans = usage ? usage.remaining <= 0 : false;
  const canScan = !outOfScans && Boolean(site.trim() || repo.trim());
  const params: Record<string, string> = { start: "1" };
  if (site.trim()) params.site = site.trim();
  if (repo.trim()) params.repo = repo.trim();
  const billingHref = `/workspaces/${slug}/settings/billing`;

  const sourceRow = "flex items-center gap-3 px-5 py-3";

  const features = [
    {
      label: "Help articles in the widget",
      icon: PanelIcon,
      on: limits.allowHelpWidget,
      plan: "Starter",
    },
    {
      label: "Help center analytics",
      icon: AnalyticsIcon,
      on: limits.allowHelpAnalytics,
      plan: "Starter",
    },
    ...(limits.monthlyHelpAiAnswers > 0
      ? []
      : [
          {
            label: "Ask AI",
            icon: SparklesIcon,
            on: false,
            plan: "Professional",
          },
        ]),
  ];

  const scanStatus = outOfScans
    ? {
        tone: "neutral" as const,
        label: monthly ? "Monthly limit reached" : "Starter",
        message: monthly ? (
          "Your scans reset on the 1st of next month."
        ) : (
          <>
            Your free setup scan is used.{" "}
            <Link
              href={billingHref}
              className="font-medium underline underline-offset-2"
            >
              Upgrade to Starter
            </Link>{" "}
            to re-scan as your product changes.
          </>
        ),
      }
    : undefined;

  const meters = (
    <>
      <UsageMeter
        label={monthly ? "Scans this month" : "Setup scan"}
        icon={SparklesIcon}
        used={usage?.used ?? 0}
        limit={usage?.limit ?? null}
      />
      <UsageMeter
        label="Collections"
        icon={BookIcon}
        used={data?.counts.collections ?? 0}
        limit={limits.maxHelpCollections}
      />
      <UsageMeter
        label="Published articles"
        icon={ArticleIcon}
        used={data?.counts.published ?? 0}
        limit={limits.maxHelpArticles}
        unit="published"
      />
      {limits.monthlyHelpAiAnswers > 0 ? (
        <UsageMeter
          label="Ask AI answers this month"
          icon={SparklesIcon}
          used={data?.counts.aiAnswers ?? 0}
          limit={limits.monthlyHelpAiAnswers}
        />
      ) : null}
    </>
  );

  if (plain) {
    // Settings window (Paper A · Rows): sources are rows with the field on the
    // right, Scan is the group's action, and plan features are quiet rows.
    const scanButton = canScan ? (
      <Button asChild>
        <Link href={helpImportHref(slug, params)}>Scan again</Link>
      </Button>
    ) : (
      <Button disabled>Scan again</Button>
    );
    return (
      <div className={plainGroupsClass}>
        <HelpVisibility slug={slug} />

        <SectionCard
          title="Draft from your website"
          meta={`Up to ${limits.helpImportMaxPages} pages and ${limits.helpImportMaxArticles} drafts per scan`}
          description={
            <>
              We read these sources and draft new help articles. New drafts never overwrite articles you already have.
              {usage?.lastImportAt
                ? ` Last scan ${relativeTime(new Date(usage.lastImportAt).toISOString())}.`
                : ""}
            </>
          }
          action={scanButton}
          status={scanStatus}
        >
          <SettingRow label="Website" description="Pages we read to draft articles.">
            <InputGroup className="h-[30px] w-[280px]">
              <WebsiteFavicon domain={site} className="size-4 shrink-0 rounded-sm" />
              <Input
                variant="plain"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                placeholder="example.com"
                aria-label="Website"
              />
            </InputGroup>
          </SettingRow>
          <SettingRow label="GitHub" description="A repo we read to draft articles.">
            <GithubRepoField
              workspaceSlug={slug}
              value={repo}
              onChange={setRepo}
              className="w-[280px] min-w-0"
              fieldClassName="h-[30px]"
            />
          </SettingRow>
        </SectionCard>

        <SectionCard title="Usage" meta={data?.plan ? `On ${data.plan.charAt(0).toUpperCase()}${data.plan.slice(1)}` : undefined}>
          <PlainUsageList
            rows={[
              { label: monthly ? "Scans this month" : "Setup scan", used: usage?.used ?? 0, limit: usage?.limit ?? null },
              { label: "Collections", used: data?.counts.collections ?? 0, limit: limits.maxHelpCollections },
              { label: "Published articles", used: data?.counts.published ?? 0, limit: limits.maxHelpArticles },
              ...(limits.monthlyHelpAiAnswers > 0
                ? [{ label: "Ask AI answers this month", used: data?.counts.aiAnswers ?? 0, limit: limits.monthlyHelpAiAnswers }]
                : []),
            ]}
          >
            {features.map(({ label, on, plan: needs }) => (
              <PlainFeatureRow key={label} label={label} on={on}>
                {on ? (
                  "Included"
                ) : (
                  <Link href={billingHref} className="font-medium text-[#2383e2] hover:underline">
                    {needs} plans
                  </Link>
                )}
              </PlainFeatureRow>
            ))}
          </PlainUsageList>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <HelpVisibility slug={slug} />

      <SectionCard
        title="Draft from your website"
        icon={<SparklesIcon className="size-4 text-primary" />}
        contentClassName="py-0"
        status={scanStatus}
      >
        <p className="py-4 text-sm text-accent">
          We read these sources and draft new help articles. New drafts never
          overwrite articles you already have.
        </p>
        <div className="-mx-5">
          <div className={sourceRow}>
            <span className="w-28 shrink-0 text-sm text-muted-foreground">
              Website
            </span>
            <InputGroup className="flex-1">
              <WebsiteFavicon domain={site} className="size-4 shrink-0 rounded-sm" />
              <Input
                variant="plain"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                placeholder="example.com"
                aria-label="Website"
              />
            </InputGroup>
          </div>
          <div className={sourceRow}>
            <span className="w-28 shrink-0 text-sm text-muted-foreground">
              GitHub
            </span>
            <GithubRepoField
              workspaceSlug={slug}
              value={repo}
              onChange={setRepo}
              className="min-w-0 flex-1"
              fieldClassName="h-9"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <p className="text-xs text-muted-foreground">
              Up to {limits.helpImportMaxPages} pages and{" "}
              {limits.helpImportMaxArticles} drafts per scan
              {usage?.lastImportAt
                ? ` · last scan ${relativeTime(new Date(usage.lastImportAt).toISOString())}`
                : ""}
            </p>
            {canScan ? (
              <Button asChild size="sm">
                <Link
                  href={helpImportHref(slug, params)}
                >
                  <SparklesIcon className="size-3.5" />
                  Scan again
                </Link>
              </Button>
            ) : (
              <Button size="sm" disabled>
                <SparklesIcon className="size-3.5" />
                Scan again
              </Button>
            )}
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Help center usage" contentClassName="py-0">
        <div className="-mx-5">
          {meters}
          {features.map(({ label, icon: Icon, on, plan: needs }) => (
            <div
              key={label}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm"
            >
              <div className="flex items-center gap-3">
                <Icon className="size-4 text-muted-foreground" />
                {label}
              </div>
              {on ? (
                <span className="text-xs text-muted-foreground">Included</span>
              ) : (
                <Link
                  href={billingHref}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {needs} plans
                </Link>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
