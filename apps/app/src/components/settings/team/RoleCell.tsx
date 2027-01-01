import { DotsIcon } from "@/components/requests/page/icons";
import React from "react";
import { TableCell } from "@featul/ui/components/table";
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem } from "@featul/ui/components/popover";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { MoreVertical } from "@/components/global/icons";
import type { Member } from "../../../types/team";
import { roleBadgeClass } from "./RoleBadge";
import { ActionTooltip } from "@/components/global/ActionTooltip";

interface RoleCellProps {
  m: Member;
  menuFor: string | null;
  setMenuFor: (id: string | null) => void;
  onRoleChange: (userId: string, role: "admin" | "member" | "viewer") => void;
  onRemoveMember: (userId: string) => void;
}

/** The member's menu: pick a role, or remove them. In the window it is a quiet "…" shown on row hover. */
export function MemberMenu({
  m,
  menuFor,
  setMenuFor,
  onRoleChange,
  onRemoveMember,
  plain = false,
}: RoleCellProps & { plain?: boolean }) {
  return (
    <Popover open={menuFor === m.userId} onOpenChange={(v) => setMenuFor(v ? m.userId : null)}>
      <ActionTooltip label="More actions">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="nav"
            size="icon-sm"
            disabled={m.isOwner === true}
            aria-label={plain ? `Actions for ${m.name || m.email || "member"}` : "More"}
          >
            {plain ? <DotsIcon className="size-4" /> : <MoreVertical className="size-4" />}
          </Button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list align={plain ? "end" : undefined} className="min-w-0 w-fit">
        <PopoverList>
          {(["admin", "member", "viewer"] as const).map((r) => (
            <PopoverListItem
              key={r}
              role="menuitemradio"
              aria-checked={m.role === r}
              onClick={() => onRoleChange(m.userId, r)}
            >
              <span className="text-sm capitalize">{r}</span>
              {m.role === r ? <span className="ml-auto text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
          {!m.isOwner ? (
            <PopoverListItem role="menuitem" onClick={() => onRemoveMember(m.userId)}>
              <span className="text-sm text-red-500">Remove</span>
            </PopoverListItem>
          ) : null}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

export default function RoleCell({
  m,
  menuFor,
  setMenuFor,
  onRoleChange,
  onRemoveMember,
}: RoleCellProps) {
  return (
    <TableCell className="px-4 w-48">
      <div className="grid min-h-8 grid-cols-[2rem_1fr_2rem] items-center">
        <span className={cn("col-start-2 text-xs px-2 py-0.5 rounded-lg capitalize justify-self-center", roleBadgeClass(m.role, m.isOwner))}>
          {m.isOwner ? "owner" : m.role}
        </span>
        <div className="col-start-3 justify-self-end">
          <MemberMenu
            m={m}
            menuFor={menuFor}
            setMenuFor={setMenuFor}
            onRoleChange={onRoleChange}
            onRemoveMember={onRemoveMember}
          />
        </div>
      </div>
    </TableCell>
  );
}
