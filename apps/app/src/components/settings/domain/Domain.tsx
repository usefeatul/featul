"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import { useDomain, useDomainActions } from "../../../lib/domain/service";
import type { DomainInfo } from "../../../types/domain";
import AddDomainDialog from "./AddDomainDialog";
import CopyValueButton from "./CopyValueButton";
import { normalizePlan } from "@/lib/plan";
import { useCanEditDomain } from "@/hooks/useWorkspaceAccess";
import { workspaceHost } from "@/config/domain";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import WorkspaceMark from "@/components/global/WorkspaceMark";
import { plainGroupsClass, SettingsPlainContext, useSettingsPlain } from "../global/plain";
import { PlainEmptySentences } from "../global/empty";
import Pricing from "@/components/sidebar/pricing";
import { ToolRow, ToolSentence } from "../integrations/row";
import { FeatureRing, UsageRing } from "../billing/usage";

/*
 * Domain (Paper "Settings · Domain options", Domain 2): each address is a row
 * like the Integrations rows. The featul.com one always works; the custom one
 * opens to the two DNS records, each saying whether the last check found it.
 * Both rows show the workspace's logo when it has one, a globe when it doesn't.
 * With no custom domain the rows end in the ghost well of Domain 5's empty state.
 */

type RecordCheck = { cname: boolean; txt: boolean } | null;

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4", className)}>
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path
        d="M1.5 8h13M8 1.2c2 2 2.6 4.2 2.6 6.8S10 12.8 8 14.8M8 1.2C6 3.2 5.4 5.4 5.4 8S6 12.8 8 14.8"
        fill="none"
        strokeWidth="1.1"
        className="stroke-white dark:stroke-[#191919]"
      />
    </svg>
  );
}

function RecordValue({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      <code title={value} className={cn("min-w-0 truncate font-mono text-[12px]", notion.text)}>
        {value}
      </code>
      <CopyValueButton value={value} label={label} className="size-6 shrink-0 rounded-md p-0" />
    </div>
  );
}

function RecordRow({
  type,
  name,
  value,
  found,
}: {
  type: string;
  name: string;
  value: string;
  /** `null` before the first check. */
  found: boolean | null;
}) {
  const status = (
    <span
      className={cn(
        "shrink-0 text-xs",
        found === null ? notion.faint : found ? "text-[#448361] dark:text-[#6FB38A]" : "text-[#D9730D] dark:text-[#E59A5B]",
      )}
    >
      {found === null ? "Not checked yet" : found ? "Found" : "Not found yet"}
    </span>
  );
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-[#EDEDEB] bg-white px-2.5 py-1.5 sm:h-9 sm:flex-row sm:items-center sm:gap-3 sm:py-0 dark:border-white/[0.06] dark:bg-[#191919]">
      <div className="flex items-center justify-between gap-3 sm:contents">
        <span className={cn("w-12 shrink-0 text-xs font-semibold", notion.text)}>{type}</span>
        <span className="sm:hidden">{status}</span>
      </div>
      <RecordValue value={name} label={`${type} name`} className="sm:flex-1" />
      <RecordValue value={value} label={`${type} value`} className="sm:flex-[1.2]" />
      <span className="hidden w-24 justify-end sm:flex">{status}</span>
    </div>
  );
}

const linkButton =
  "cursor-pointer text-[13px] font-medium disabled:cursor-default disabled:opacity-50 hover:underline disabled:no-underline";

export default function DomainSection({
  slug,
  initialPlan,
  initialInfo,
  initialDefaultDomain,
}: {
  slug: string;
  initialPlan?: string;
  initialInfo?: DomainInfo;
  initialDefaultDomain?: string;
}) {
  const [addOpen, setAddOpen] = React.useState(false);
  const [plansOpen, setPlansOpen] = React.useState(false);
  const [rowOpen, setRowOpen] = React.useState(initialInfo?.status !== "verified");
  const [check, setCheck] = React.useState<RecordCheck>(null);
  const initialDomainData =
    initialInfo !== undefined || initialDefaultDomain !== undefined || initialPlan !== undefined
      ? {
          info: initialInfo ?? null,
          plan: String(initialPlan || "free"),
          defaultDomain: String(initialDefaultDomain || ""),
        }
      : undefined;
  const { data, isLoading } = useDomain(slug, initialDomainData);
  const plan = normalizePlan(data?.plan || "free");
  const info = data?.info ?? null;
  const canUse = plan === "starter" || plan === "professional";
  const { loading: accessLoading, canEditDomain } = useCanEditDomain(slug);
  const plain = useSettingsPlain();

  const { createMutation, verifyMutation, deleteMutation, handleCreate, handleVerify, handleDelete } =
    useDomainActions({
      slug,
      info,
      canUse,
      canEditDomain,
      onCreated: () => {
        setAddOpen(false);
        setRowOpen(true);
        setCheck(null);
      },
    });

  // Which records the last check found; a verified domain has both.
  const result = verifyMutation.data;
  React.useEffect(() => {
    if (result?.ok) setCheck({ cname: Boolean(result.cnameValid), txt: Boolean(result.txtValid) });
  }, [result]);

  const busy = isLoading || accessLoading || !canEditDomain;
  const verified = info?.status === "verified";
  const found = verified ? { cname: true, txt: true } : check;
  const foundCount = found ? Number(found.cname) + Number(found.txt) : 0;
  const featulHost = workspaceHost(slug);

  const customRow = info?.host ? (
    <ToolRow
      icon={
        <WorkspaceMark
          slug={slug}
          className="rounded-[4px]"
          fallback={<GlobeIcon className="text-[#2383E2] dark:text-[#4A9BEA]" />}
        />
      }
      name={info.host}
      open={rowOpen}
      onToggle={() => setRowOpen((open) => !open)}
      mark={verified ? undefined : <UsageRing ratio={foundCount / 2} near />}
      status={
        verified
          ? "Live"
          : found
            ? `${foundCount} of 2 records found`
            : info.status === "error"
              ? "Records not found"
              : "Waiting for DNS records"
      }
    >
      <ToolSentence>
        {verified
          ? "Your site is live here, with a secure lock. The records below keep it that way."
          : "Add these two records where you bought the domain, then check again."}
      </ToolSentence>
      <div className="flex flex-col gap-1.5 pb-1">
        <RecordRow type="CNAME" name={info.cnameName} value={info.cnameTarget} found={found ? found.cname : null} />
        <RecordRow type="TXT" name={info.txtName} value={info.txtValue} found={found ? found.txt : null} />
      </div>
      <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1">
        {verified ? (
          <a
            href={`https://${info.host}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(linkButton, "text-[#2383E2] dark:text-[#5B9FE8]")}
          >
            Visit
          </a>
        ) : (
          <button
            type="button"
            onClick={handleVerify}
            disabled={busy || verifyMutation.isPending || deleteMutation.isPending}
            className={cn(linkButton, "text-[#2383E2] dark:text-[#5B9FE8]")}
          >
            {verifyMutation.isPending ? "Checking…" : "Check now"}
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy || deleteMutation.isPending}
          className={cn(linkButton, notion.label)}
        >
          {deleteMutation.isPending ? "Removing…" : "Remove domain"}
        </button>
        {!verified && check ? (
          <span className={cn("ml-auto text-[13px]", notion.faint)}>Checked just now</span>
        ) : null}
      </div>
    </ToolRow>
  ) : (
    canUse ? (
      <PlainEmptySentences
        kind="domain"
        label="Custom domain"
        title="No custom domain yet"
        line="We'll tell you the two records to add, in plain words."
        action={canEditDomain && !isLoading ? { label: "Add domain", onClick: () => setAddOpen(true) } : undefined}
      />
    ) : (
      // Paper "Domain ghost 1": the same well with a green lock for the +, and the plans.
      <PlainEmptySentences
        kind="domain"
        badge="lock"
        label="Custom domain"
        title="Custom domains come with Starter"
        line={`feedback.yourcompany.com instead of ${featulHost}`}
      >
        <button
          type="button"
          onClick={() => setPlansOpen(true)}
          className="mt-2.5 inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-[#4D7A1B] px-3 text-[13px] font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring dark:bg-[#8DBA52] dark:text-[#17230B]"
        >
          See plans
        </button>
      </PlainEmptySentences>
    )
  );

  const content = (
    <div className={plainGroupsClass}>
      <SectionCard title="Addresses" meta="One custom domain on Starter and up">
        <div className="flex flex-col gap-0.5">
          <div className="-mx-2 flex h-9 items-center gap-2.5 px-2 text-sm">
            <WorkspaceMark slug={slug} className="rounded-[4px]" fallback={<GlobeIcon className={notion.faint} />} />
            <span className={cn("min-w-0 flex-1 truncate font-medium", notion.text)}>{featulHost}</span>
            <FeatureRing on />
            <span className={cn("hidden shrink-0 text-[13px] sm:inline", notion.label)}>Featul address</span>
            <ActionTooltip label="Visit">
              <a
                href={`https://${featulHost}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${featulHost}`}
                className={cn("flex size-3 shrink-0 items-center justify-center", notion.faint)}
              >
                <svg viewBox="0 0 12 12" aria-hidden className="size-3">
                  <path
                    d="M3.5 8.5l5-5M4.5 3.5h4v4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </ActionTooltip>
          </div>
          {customRow}
        </div>
        <AddDomainDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          onSave={(value) => handleCreate(value)}
          saving={createMutation.isPending}
        />
        {canUse ? null : (
          <Pricing slug={slug} collapsed={false} plan={plan} open={plansOpen} onOpenChange={setPlansOpen} />
        )}
      </SectionCard>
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
