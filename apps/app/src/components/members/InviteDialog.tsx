"use client";

import InviteMemberModal from "@/components/settings/team/InviteMemberModal";
import type { Role } from "@/types/team";
import { useMemberActions } from "./use-members";

/** The workspace invite dialog, opened on a role. `null` until it has been asked for. */
export function InviteDialog({
  slug,
  role,
  open,
  onOpenChange,
}: {
  slug: string;
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { refresh } = useMemberActions(slug);
  // Mounted once asked for, and kept, so it can fade out when closed.
  if (!role) return null;
  return (
    <InviteMemberModal
      slug={slug}
      open={open}
      onOpenChange={onOpenChange}
      initialRole={role}
      onInvited={() => void refresh()}
    />
  );
}
