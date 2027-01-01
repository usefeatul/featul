import React from "react";
import { TableRow, TableCell } from "@featul/ui/components/table";
import { Button } from "@featul/ui/components/button";
import { Avatar, AvatarImage, AvatarFallback } from "@featul/ui/components/avatar";
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem, PopoverSeparator } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { MoreVertical } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { PlainCellMenu, PlainDangerItem, plainTableRowClass, useSettingsPlain } from "../global/plain";
import { PlainAvatar } from "./plain";
import type { Invite } from "../../../types/team";
import { getInitials } from "@/utils/user";
import { client } from "@featul/api/client";
import { toast } from "sonner";
import { roleBadgeClass } from "./RoleBadge";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { formatExpiryLabel } from "@/lib/time";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";

interface InviteRowProps {
  slug: string;
  i: Invite;
  onChanged: () => void;
}

export default function InviteRow({
  slug,
  i,
  onChanged,
}: InviteRowProps) {
  const plain = useSettingsPlain();
  const [menuFor, setMenuFor] = React.useState<string | null>(null);
  const updatingRef = React.useRef<boolean>(false);
  const expiryLabel = formatExpiryLabel(i.expiresAt) || "Expires soon";

  const handleUpdateRole = async (newRole: "admin" | "member" | "viewer"): Promise<void> => {
    if (updatingRef.current) return;
    if (newRole === i.role) {
      setMenuFor(null);
      return;
    }
    updatingRef.current = true;
    try {
      const revokeRes = await client.team.revokeInvite.$post({ slug, inviteId: i.id });
      if (!revokeRes.ok) {
        const err = (await revokeRes.json().catch(() => null)) as { message?: string } | null;
        throw new Error(err?.message || "Revoke failed");
      }
      const inviteRes = await client.team.invite.$post({ slug, email: i.email, role: newRole });
      if (!inviteRes.ok) {
        const err = (await inviteRes.json().catch(() => null)) as { message?: string } | null;
        throw new Error(err?.message || "Invite failed");
      }
      toast.success("Invite updated");
      captureAnalyticsEvent(analyticsEvents.inviteUpdated, {
        workspace_slug: slug,
        role: newRole,
      });
      onChanged();
      setMenuFor(null);
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Failed to update invite");
    } finally {
      updatingRef.current = false;
    }
  };

  const handleRevoke = async (): Promise<void> => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    try {
      const res = await client.team.revokeInvite.$post({ slug, inviteId: i.id });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(err?.message || "Revoke failed");
      }
      toast.success("Invite revoked");
      captureAnalyticsEvent(analyticsEvents.inviteRevoked, {
        workspace_slug: slug,
      });
      onChanged();
      setMenuFor(null);
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Failed to revoke invite");
    } finally {
      updatingRef.current = false;
    }
  };

  const handleResend = async (): Promise<void> => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    try {
      const res = await client.team.resendInvite.$post({ slug, inviteId: i.id });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(err?.message || "Resend failed");
      }
      toast.success("Invite resent");
      captureAnalyticsEvent(analyticsEvents.inviteResent, {
        workspace_slug: slug,
        role: i.role,
      });
      onChanged();
      setMenuFor(null);
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Failed to resend invite");
    } finally {
      updatingRef.current = false;
    }
  };

  const roleItems = (["admin", "member", "viewer"] as const).map((r) => (
    <PopoverListItem
      key={r}
      role="menuitemradio"
      aria-checked={i.role === r}
      onClick={() => handleUpdateRole(r)}
    >
      <span className="text-sm capitalize">{r}</span>
      {i.role === r ? <span className="ml-auto pl-6 text-xs">✓</span> : null}
    </PopoverListItem>
  ));

  const menu = (
    <Popover open={menuFor === i.id} onOpenChange={(v) => setMenuFor(v ? i.id : null)}>
      <ActionTooltip label="More actions">
        <PopoverTrigger asChild>
          <Button type="button" variant="nav" size="icon-sm" aria-label="More">
            <MoreVertical className="size-4" />
          </Button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list className="min-w-0 w-fit">
        <PopoverList>
          {roleItems}
          <PopoverListItem role="menuitem" onClick={handleResend}>
            <span className="text-sm text-primary">Resend</span>
          </PopoverListItem>
          <PopoverListItem role="menuitem" onClick={handleRevoke}>
            <span className="text-sm text-destructive">Revoke</span>
          </PopoverListItem>
        </PopoverList>
      </PopoverContent>
    </Popover>
  );

  if (plain) {
    return (
      <div role="row" className={plainTableRowClass}>
        <span role="cell" className="flex min-w-0 flex-[1.2] items-center gap-2.5">
          <PlainAvatar name={i.email} />
          <span className="truncate font-medium">{i.email}</span>
        </span>
        <span role="cell" className={cn("min-w-0 flex-1 truncate max-sm:hidden", notion.label)}>{expiryLabel}</span>
        <PlainCellMenu
          className="w-24"
          value={<span className="capitalize">{i.role}</span>}
          label={`Invite for ${i.email}`}
          open={menuFor === i.id}
          onOpenChange={(v) => setMenuFor(v ? i.id : null)}
        >
          {roleItems}
          <PopoverSeparator />
          <PopoverListItem role="menuitem" onClick={handleResend}>
            <span className="text-sm">Resend invite</span>
          </PopoverListItem>
          <PlainDangerItem onClick={handleRevoke}>Revoke invite</PlainDangerItem>
        </PlainCellMenu>
      </div>
    );
  }

  return (
    <TableRow>
      <TableCell className="px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar>
            <AvatarImage src="" alt={i.email} />
            <AvatarFallback>{getInitials(i.email)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="font-medium truncate">{i.email}</div>
            <div className="text-xs text-accent">{expiryLabel}</div>
          </div>
        </div>
      </TableCell>
      <TableCell className="px-4 w-48">
        <div className="grid min-h-8 grid-cols-[2rem_1fr_2rem] items-center">
          <span className={cn("col-start-2 text-xs px-2 py-0.5 rounded-lg capitalize justify-self-center", roleBadgeClass(i.role))}>{i.role}</span>
          <div className="col-start-3 justify-self-end">
            {menu}
          </div>
        </div>
      </TableCell>
    </TableRow>
  );
}
