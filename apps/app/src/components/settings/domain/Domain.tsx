"use client";

import React from "react";
import SectionCard, { type SectionCardStatus } from "../global/SectionCard";
import PlanNotice from "../global/PlanNotice";
import RecordsTable from "./RecordsTable";
import { useDomain, useDomainActions } from "../../../lib/domain/service";
import type { DomainInfo } from "../../../types/domain";
import { Label } from "@featul/ui/components/label";
import DomainActions from "./DomainActions";
import AddDomainDialog from "./AddDomainDialog";
import DomainHostField from "./DomainHostField";
import { ArrowIcon } from "@/components/global/icons";
import { normalizePlan } from "@/lib/plan";
import { useCanEditDomain } from "@/hooks/useWorkspaceAccess";
import { LoadingButton } from "@/components/global/LoadingButton";
import { workspaceHost } from "@/config/domain";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import SettingRow from "../global/row";
import { useSettingsPlain } from "../global/plain";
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
  const [open, setOpen] = React.useState(false);
  const initialDomainData =
    initialInfo !== undefined ||
    initialDefaultDomain !== undefined ||
    initialPlan !== undefined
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

  const {
    createMutation,
    verifyMutation,
    deleteMutation,
    handleCreate,
    handleVerify,
    handleDelete,
  } = useDomainActions({
    slug,
    info,
    canUse,
    canEditDomain,
    onCreated: () => setOpen(false),
  });
  const currentHost = info?.host || workspaceHost(slug);
  const status: SectionCardStatus | undefined = !info?.host
    ? undefined
    : verifyMutation.isPending
      ? {
          tone: "info",
          label: "In progress",
          message: "Checking your DNS records. This may take a moment.",
        }
      : info.status === "verified"
        ? { tone: "success", label: "Verified" }
        : {
            tone: "warning",
            label: "Action needed",
            message:
              info.status === "error"
                ? "Domain verification failed. Check the DNS records shown above with your provider, then verify again."
                : "Add the DNS records shown above with your domain provider, then verify your domain.",
          };

  const visitLink = (
    <a
      href={`https://${currentHost}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Visit
      <ArrowIcon className="size-3.5" />
    </a>
  );
  const actionsMenu = info?.host ? (
    <span className="inline-flex items-center">
      <DomainActions
        verifying={verifyMutation.isPending}
        deleting={deleteMutation.isPending}
        onVerify={handleVerify}
        onDelete={handleDelete}
        disabled={!canEditDomain}
      />
    </span>
  ) : null;

  return (
    <div className={plain ? "flex flex-col gap-3" : "space-y-4"}>
      <SectionCard
        title={plain ? "Custom domain" : "Manage Domain"}
        description={
          plain ? "Serve your public site from your own domain." : "Create a custom domain for your workspace."
        }
        status={status}
        action={
          info?.host ? (
            info.status !== "verified" || verifyMutation.isPending ? (
              <LoadingButton
                type="button"
                variant="card"
                size="sm"
                onClick={handleVerify}
                loading={verifyMutation.isPending}
                disabled={
                  isLoading ||
                  accessLoading ||
                  !canEditDomain ||
                  deleteMutation.isPending
                }
              >
                {verifyMutation.isPending ? "Verifying" : "Verify domain"}
              </LoadingButton>
            ) : undefined
          ) : (
            <LoadingButton
              type="button"
              onClick={() => setOpen(true)}
              disabled={isLoading || accessLoading || !canUse || !canEditDomain}
            >
              Add domain
            </LoadingButton>
          )
        }
      >
        {plain ? (
          <div className="flex flex-col">
            <SettingRow
              label="Address"
              description={
                <span className={cn("font-mono text-[12px]", notion.text)}>
                  https://{currentHost}
                </span>
              }
            >
              <Button variant="card" asChild>
                <a href={`https://${currentHost}`} target="_blank" rel="noopener noreferrer">
                  Visit
                </a>
              </Button>
              {actionsMenu}
            </SettingRow>
            {info?.host ? (
              <div className="pt-3">
                <div className={cn("pb-1 text-[13px] font-medium", notion.text)}>DNS records</div>
                <RecordsTable info={info} />
              </div>
            ) : null}
          </div>
        ) : (
        <div className="space-y-4">
          <DomainHostField
            value={currentHost}
            readOnly
            trailing={
              <>
                {visitLink}
                {actionsMenu}
              </>
            }
          />

          {info?.host ? (
            <div className="space-y-2">
              <Label className="block">DNS Records</Label>
              <RecordsTable info={info} />
            </div>
          ) : null}
        </div>
        )}
        <AddDomainDialog
          open={open}
          onOpenChange={setOpen}
          onSave={(v) => handleCreate(v)}
          saving={createMutation.isPending}
        />
      </SectionCard>
      <PlanNotice slug={slug} feature="domain" plan={initialPlan || plan} />
    </div>
  );
}
