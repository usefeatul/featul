"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useCanInvite } from "@/hooks/useWorkspaceAccess";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";
import { useCardDismissal } from "./dismissal";
import Pricing from "./pricing";
import Stack, { cardActionClass, type StackCard } from "./stack";
import { UpgradeIcon } from "@/components/global/icons";
import { cn } from "@featul/ui/lib/utils";
import { sidebarActionRowClassName, sidebarRailRowClassName } from "./styles";

type Plan = "free" | "starter" | "professional" | null;

function useWorkspacePlan(slug: string, initialPlan?: Plan) {
  const { data: workspace } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(slug),
    queryFn: () => fetchWorkspaceBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
    refetchOnMount: false,
  });
  return workspace?.plan ?? initialPlan;
}

/** A standing "Upgrade plan" row for free workspaces. */
export function UpgradeRow({ slug, collapsed, initialPlan }: {
  slug: string;
  collapsed: boolean;
  initialPlan?: Plan;
}) {
  const plan = useWorkspacePlan(slug, initialPlan);
  if (!slug || plan !== "free") return null;
  return (
    // Pricing's own collapsed button is for the card stack, so the rail passes a row too.
    <Pricing
      key={slug}
      slug={slug}
      collapsed={false}
      plan={plan}
      triggerClassName={cn(sidebarActionRowClassName, "text-primary", collapsed && sidebarRailRowClassName)}
    >
      <UpgradeIcon aria-hidden className="size-4 shrink-0" />
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>Upgrade plan</span>
    </Pricing>
  );
}

export default function Upgrade({ slug, collapsed, initialPlan, userKey, inviteOnly = false }: {
  slug: string;
  userKey: string;
  collapsed: boolean;
  initialPlan?: Plan;
  /** For a sidebar that has its own upgrade row. */
  inviteOnly?: boolean;
}) {
  const scope = `${encodeURIComponent(userKey)}:${slug}`;
  const upgrade = useCardDismissal(`featul:upgrade-dismissed:${scope}`);
  const invite = useCardDismissal(`featul:invite-dismissed:${scope}`);
  const { canInvite, loading: accessLoading } = useCanInvite(slug);
  const plan = useWorkspacePlan(slug, initialPlan);
  if (!slug || !plan || !upgrade.ready || !invite.ready || accessLoading) return null;

  const canUpgrade = !inviteOnly && plan !== "professional";
  const pricing = (
    <Pricing key={slug} slug={slug} collapsed={collapsed} plan={plan} triggerClassName={cardActionClass.blue} />
  );
  // Preserve the compact plan shortcut; the expanded sidebar owns the card stack.
  if (collapsed) {
    return canUpgrade && upgrade.visible ? (
      <div className="flex shrink-0 justify-center px-1.5 py-3">{pricing}</div>
    ) : null;
  }

  const cards: StackCard[] = [];
  if (canUpgrade && upgrade.visible) cards.push({
    id: "upgrade",
    label: "Plan",
    tone: "blue",
    title: "Need more room?",
    description: "Higher limits as your team grows.",
    action: pricing,
    dismiss: upgrade.dismiss,
  });
  if (canInvite && invite.visible) cards.push({
    id: "invite",
    label: "Team",
    tone: "lilac",
    title: "Better together",
    description: "Invite your team to review requests.",
    action: <Link className={cardActionClass.lilac} href={`/workspaces/${slug}/settings/team`}>Invite teammates</Link>,
    dismiss: invite.dismiss,
  });

  return <Stack key={scope} cards={cards} />;
}
