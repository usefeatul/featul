import React from "react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@featul/ui/components/table";
import type { Invite } from "../../../types/team";
import InviteRow from "./InviteRow";
import { PlainTable, useSettingsPlain } from "../global/plain";
import { PlainEmptyTable } from "../global/empty";

interface InvitesListProps {
  slug: string;
  invites: Invite[];
  loading: boolean;
  onChanged: () => void;
}

export default function InvitesList({
  slug,
  invites,
  loading,
  onChanged,
}: InvitesListProps) {
  const plain = useSettingsPlain();
  if (plain) {
    if (invites.length === 0 && !loading) {
      return (
        <PlainEmptyTable
          kind="invite"
          label="Pending invites"
          head={
            <>
              <span className="flex-[1.2]">Email</span>
              <span className="flex-1">Expires</span>
              <span className="w-20 shrink-0">Role</span>
              <span aria-hidden className="w-7 shrink-0" />
            </>
          }
          title="No pending invites"
          line="People you invite wait here until they join."
        />
      );
    }
    return (
      <PlainTable
        label="Pending invites"
        head={
          <>
            <span className="flex-[1.2]">Email</span>
            <span className="flex-1">Expires</span>
            <span className="w-20 shrink-0">Role</span>
            <span aria-hidden className="w-7 shrink-0" />
          </>
        }
      >
        {invites.map((i) => (
          <InviteRow key={i.id} slug={slug} i={i} onChanged={onChanged} />
        ))}
      </PlainTable>
    );
  }
  if (invites.length === 0 && !loading) {
    return (
      <Table variant="settings" containerClassName="-mx-5 w-[calc(100%+2.5rem)]">
        <TableHeader>
          <TableRow>
            <TableHead className="px-4">Email</TableHead>
            <TableHead className="w-48 px-4 text-center">Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={2} className="px-4 py-8 text-accent">
              No pending invites
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  }

  return (
    <Table variant="settings" containerClassName="-mx-5 w-[calc(100%+2.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead className="px-4">Email</TableHead>
          <TableHead className="w-48 px-4 text-center">Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invites.map((i) => (
          <InviteRow key={i.id} slug={slug} i={i} onChanged={onChanged} />
        ))}
      </TableBody>
    </Table>
  );
}
