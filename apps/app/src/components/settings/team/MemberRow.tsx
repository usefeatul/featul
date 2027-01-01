import React from "react";
import { TableRow, TableCell } from "@featul/ui/components/table";
import { Avatar, AvatarImage, AvatarFallback } from "@featul/ui/components/avatar";
import RoleCell from "./RoleCell";
import { PopoverListItem, PopoverSeparator } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PlainCellMenu, PlainCellText, PlainDangerItem, plainTableRowClass, useSettingsPlain } from "../global/plain";
import { PlainAvatar } from "./plain";
import type { Member } from "../../../types/team";
import { getInitials } from "@/utils/user";

const ROLES = ["admin", "member", "viewer"] as const;

interface MemberRowProps {
  m: Member;
  menuFor: string | null;
  setMenuFor: (id: string | null) => void;
  onRoleChange: (userId: string, role: "admin" | "member" | "viewer") => void;
  onRemoveMember: (userId: string) => void;
}

export default function MemberRow({
  m,
  menuFor,
  setMenuFor,
  onRoleChange,
  onRemoveMember,
}: MemberRowProps) {
  const plain = useSettingsPlain();
  if (plain) {
    const name = m.name || m.email || m.userId;
    return (
      <div role="row" className={plainTableRowClass}>
        <span role="cell" className="flex min-w-0 flex-[1.2] items-center gap-2.5">
          <PlainAvatar src={m.image} name={name} />
          <span className="truncate font-medium">{name}</span>
        </span>
        <span role="cell" className={cn("min-w-0 flex-1 truncate", notion.label)}>
          {m.email && m.name ? m.email : ""}
        </span>
        {m.isOwner ? (
          <PlainCellText className="w-24">Owner</PlainCellText>
        ) : (
          <PlainCellMenu
            className="w-24"
            value={<span className="capitalize">{m.role}</span>}
            label={`${name}'s role`}
            open={menuFor === m.userId}
            onOpenChange={(v) => setMenuFor(v ? m.userId : null)}
          >
            {ROLES.map((r) => (
              <PopoverListItem
                key={r}
                role="menuitemradio"
                aria-checked={m.role === r}
                onClick={() => {
                  setMenuFor(null);
                  onRoleChange(m.userId, r);
                }}
              >
                <span className="text-sm capitalize">{r}</span>
                {m.role === r ? <span className="ml-auto pl-6 text-xs">✓</span> : null}
              </PopoverListItem>
            ))}
            <PopoverSeparator />
            <PlainDangerItem
              onClick={() => {
                setMenuFor(null);
                onRemoveMember(m.userId);
              }}
            >
              Remove from workspace
            </PlainDangerItem>
          </PlainCellMenu>
        )}
      </div>
    );
  }
  return (
    <TableRow>
      <TableCell className="px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar>
            <AvatarImage src={m.image || ""} alt={m.name || m.email || ""} />
            <AvatarFallback>{getInitials(m.name || m.email || "")}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="font-medium truncate">{m.name || m.email || m.userId}</div>
            <div className="text-xs text-accent truncate">{m.email}</div>
          </div>
        </div>
      </TableCell>
      <RoleCell m={m} menuFor={menuFor} setMenuFor={setMenuFor} onRoleChange={onRoleChange} onRemoveMember={onRemoveMember} />
    </TableRow>
  );
}
