import type { BillingUsage } from "@/types/billing";
import React from "react";
import BrandingSection from "../branding/Branding";
import TeamSection from "../team/Team";
import FeedbackSection from "../feedback/Feedback";
import ChangelogSection from "../changelog/Changelog";
import HelpCenterSection from "../help/HelpCenter";
import BillingSection from "../billing/Billing";
import DomainSection from "../domain/Domain";
import IntegrationsSection from "../integrations/Integrations";
import DevelopersSection from "../developers/Developers";

import DataSection from "../data/Data";
import WorkspaceSection from "../workspace/Workspace";
import type { DomainInfo } from "../../../types/domain";
import type { Integration } from "@/hooks/useIntegrations";
import type { ImportCounts } from "@/lib/workspace";
import BoardSettings from "../board/Board";
import type { Member, Invite } from "../../../types/team";
import type { BrandingConfig } from "../../../types/branding";
import type { FeedbackBoardSettings } from "@/hooks/useGlobalBoardToggle";
import type { FeedbackTag } from "../feedback/ManageTags";
import type { ChangelogTag } from "../changelog/ChangelogTags";

type Props = {
  slug: string;
  initialWorkspaceId?: string;
  initialWorkspaceOwnerId?: string;
  initialTrialEligible?: boolean;
  initialBillingUsage?: BillingUsage;
  initialBillingSubscription?: {
    id: string;
    plan: string;
    status: string;
    stripeSubscriptionId?: string | null;
    billingInterval?: string | null;
    periodEnd?: string | null;
    cancelAtPeriodEnd?: boolean | null;
    trialEnd?: string | null;
  } | null;
  selectedSection?: string;
  initialTimezone?: string;
  initialTeam?: { members: Member[]; invites: Invite[]; meId: string | null };
  initialChangelogVisible?: boolean;
  initialChangelogTags?: ChangelogTag[];
  initialHidePoweredBy?: boolean;
  initialPlan?: string;
  initialBrandingConfig?: BrandingConfig | null;
  initialWorkspaceName?: string;
  initialDomainInfo?: DomainInfo;
  initialDefaultDomain?: string;
  initialFeedbackBoards?: FeedbackBoardSettings[];
  initialFeedbackTags?: FeedbackTag[];
  initialIntegrations?: Integration[];
  initialImportCounts?: ImportCounts;
};

export default function SettingsServer({
  slug,
  initialWorkspaceId,
  initialWorkspaceOwnerId,
  initialTrialEligible,
  initialBillingUsage,
  initialBillingSubscription,
  selectedSection,
  initialTimezone,
  initialTeam,
  initialChangelogVisible,
  initialChangelogTags,
  initialHidePoweredBy,
  initialPlan,
  initialBrandingConfig,
  initialWorkspaceName,
  initialDomainInfo,
  initialDefaultDomain,
  initialFeedbackBoards,
  initialFeedbackTags,
  initialIntegrations,
  initialImportCounts,
}: Props) {
  const selected: string =
    typeof selectedSection === "string" && selectedSection
      ? selectedSection
      : "branding";
  return (
    <section className="mx-auto w-full max-w-4xl">
      <SectionRenderer
        slug={slug}
        initialWorkspaceId={initialWorkspaceId}
        initialWorkspaceOwnerId={initialWorkspaceOwnerId}
        initialTrialEligible={initialTrialEligible}
        initialBillingUsage={initialBillingUsage}
        initialBillingSubscription={initialBillingSubscription}
        section={selected}
        initialTimezone={initialTimezone}
        initialTeam={initialTeam}
        initialChangelogVisible={initialChangelogVisible}
        initialChangelogTags={initialChangelogTags}
        initialHidePoweredBy={initialHidePoweredBy}
        initialPlan={initialPlan}
        initialBrandingConfig={initialBrandingConfig}
        initialWorkspaceName={initialWorkspaceName}
        initialDomainInfo={initialDomainInfo}
        initialDefaultDomain={initialDefaultDomain}
        initialFeedbackBoards={initialFeedbackBoards}
        initialFeedbackTags={initialFeedbackTags}
        initialIntegrations={initialIntegrations}
        initialImportCounts={initialImportCounts}
      />
    </section>
  );
}

function SectionRenderer({
  slug,
  initialWorkspaceId,
  initialWorkspaceOwnerId,
  initialTrialEligible,
  initialBillingUsage,
  initialBillingSubscription,
  section,
  initialTimezone,
  initialTeam,
  initialChangelogVisible,
  initialChangelogTags,
  initialHidePoweredBy,
  initialPlan,
  initialBrandingConfig,
  initialWorkspaceName,
  initialDomainInfo,
  initialDefaultDomain,
  initialFeedbackBoards,
  initialFeedbackTags,
  initialIntegrations,
  initialImportCounts,
}: {
  slug: string;
  initialWorkspaceId?: string;
  initialWorkspaceOwnerId?: string;
  initialTrialEligible?: boolean;
  initialBillingUsage?: BillingUsage;
  initialBillingSubscription?: {
    id: string;
    plan: string;
    status: string;
    stripeSubscriptionId?: string | null;
    billingInterval?: string | null;
    periodEnd?: string | null;
    cancelAtPeriodEnd?: boolean | null;
    trialEnd?: string | null;
  } | null;
  section: string;
  initialTimezone?: string;
  initialTeam?: { members: Member[]; invites: Invite[]; meId: string | null };
  initialChangelogVisible?: boolean;
  initialChangelogTags?: ChangelogTag[];
  initialHidePoweredBy?: boolean;
  initialPlan?: string;
  initialBrandingConfig?: BrandingConfig | null;
  initialWorkspaceName?: string;
  initialDomainInfo?: DomainInfo;
  initialDefaultDomain?: string;
  initialFeedbackBoards?: FeedbackBoardSettings[];
  initialFeedbackTags?: FeedbackTag[];
  initialIntegrations?: Integration[];
  initialImportCounts?: ImportCounts;
}) {

  switch (section) {
    case "branding":
      return (
        <BrandingSection
          slug={slug}
          initialHidePoweredBy={initialHidePoweredBy}
          initialPlan={initialPlan}
          initialConfig={initialBrandingConfig}
          initialWorkspaceName={initialWorkspaceName}
        />
      );
    case "team":
      return (
        <TeamSection
          slug={slug}
          initialMembers={initialTeam?.members}
          initialInvites={initialTeam?.invites}
          initialMeId={initialTeam?.meId}
          initialPlan={initialPlan}
        />
      );
    case "feedback":
      return (
        <FeedbackSection
          slug={slug}
          plan={initialPlan}
          initialBoards={initialFeedbackBoards}
          initialTags={initialFeedbackTags}
        />
      );
    case "board":
      return (
        <BoardSettings
          slug={slug}
          plan={initialPlan}
          initialBoards={initialFeedbackBoards}
        />
      );
    case "changelog":
      return (
        <ChangelogSection
          slug={slug}
          initialIsVisible={initialChangelogVisible}
          initialPlan={initialPlan}
          initialTags={initialChangelogTags}
          customDomain={
            initialDomainInfo?.status === "verified"
              ? initialDomainInfo.host
              : null
          }
        />
      );
    case "help":
      return <HelpCenterSection slug={slug} plan={initialPlan} />;
    case "billing":
      return (
        <BillingSection
          slug={slug}
          currentPlan={initialPlan}
          workspaceId={initialWorkspaceId}
          workspaceOwnerId={initialWorkspaceOwnerId}
          initialSubscription={initialBillingSubscription}
          trialEligible={initialTrialEligible}
          usage={initialBillingUsage}
        />
      );
    case "domain":
      return (
        <DomainSection
          slug={slug}
          initialPlan={initialPlan}
          initialInfo={initialDomainInfo}
          initialDefaultDomain={initialDefaultDomain}
        />
      );
    case "integrations":
      return <IntegrationsSection slug={slug} plan={initialPlan} initialIntegrations={initialIntegrations} />;
    case "developers":
      return <DevelopersSection slug={slug} plan={initialPlan} />;

    case "workspace":
      return (
        <WorkspaceSection
          slug={slug}
          workspaceId={initialWorkspaceId}
          workspaceName={initialWorkspaceName}
          workspaceOwnerId={initialWorkspaceOwnerId}
          timezone={initialTimezone}
        />
      );
    case "data":
      return (
        <DataSection
          slug={slug}
          plan={initialPlan}
          importCounts={initialImportCounts}
        />
      );
    default:
      return (
        <div className="bg-card rounded-lg  border p-4">Unknown section</div>
      );
  }
}
