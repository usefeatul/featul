"use client";

import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@featul/ui/components/table";
import type { DomainInfo } from "../../../types/domain";
import { dnsStatusBadgeClass } from "../../../types/domain";
import CopyValueButton from "./CopyValueButton";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PlainTable, plainTableRowClass, useSettingsPlain } from "../global/plain";

/** The window's records: quiet rows with the name and value copied on hover. */
function PlainRecords({ info }: { info: NonNullable<DomainInfo> }) {
  const status = info.status || "pending";
  const rows = [
    { type: "CNAME", name: info.cnameName, value: info.cnameTarget },
    { type: "TXT", name: info.txtName, value: info.txtValue },
  ];
  return (
    <PlainTable
      label="DNS records"
      head={
        <>
          <span className="w-14 shrink-0">Type</span>
          <span className="min-w-0 flex-1">Name</span>
          <span className="min-w-0 flex-[1.4]">Value</span>
          <span className="w-16 shrink-0 text-right">Status</span>
        </>
      }
    >
      {rows.map((row) => (
        <div key={row.type} role="row" className={plainTableRowClass}>
          <span className={cn("w-14 shrink-0 text-xs font-medium", notion.text)}>{row.type}</span>
          <PlainValue value={row.name} label={`${row.type} name`} className="flex-1" />
          <PlainValue value={row.value} label={`${row.type} value`} className="flex-[1.4]" />
          <span className={cn("w-16 shrink-0 text-right text-xs", dnsStatusBadgeClass(status))}>
            {status === "verified" ? "Valid" : status === "pending" ? "Pending" : "Failed"}
          </span>
        </div>
      ))}
    </PlainTable>
  );
}

function PlainValue({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={cn("group/value flex min-w-0 items-center gap-1", className)}>
      <code title={value} className="min-w-0 truncate font-mono text-[12px]">
        {value}
      </code>
      <span className="opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100">
        <CopyValueButton value={value} label={label} className="size-6" />
      </span>
    </div>
  );
}

function CopyableValue({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <code
        title={value}
        className="min-w-0 flex-1 truncate font-mono text-[12px] text-foreground/95"
      >
        {value}
      </code>
      <CopyValueButton value={value} label={label} />
    </div>
  );
}

export default function RecordsTable({ info }: { info: DomainInfo }) {
  const plain = useSettingsPlain();
  if (!info) return null;
  if (plain) return <PlainRecords info={info} />;
  return (
    <Table variant="settings" containerClassName="-mx-5 w-[calc(100%+2.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead className="px-3 w-20">Type</TableHead>
          <TableHead className="px-3">Name</TableHead>
          <TableHead className="px-3">Value</TableHead>
          <TableHead className="px-3 w-28 text-center">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="px-3 font-medium">CNAME</TableCell>
          <TableCell className="px-3">
            <CopyableValue value={info.cnameName} label="CNAME name" />
          </TableCell>
          <TableCell className="px-3">
            <CopyableValue value={info.cnameTarget} label="CNAME value" />
          </TableCell>
          <TableCell className="px-3 text-center">
            <span className={`text-xs font-medium ${dnsStatusBadgeClass(info.status || "pending")}`}>
              {info.status === "verified" ? "VALID" : "PENDING"}
            </span>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="px-3 font-medium">TXT</TableCell>
          <TableCell className="px-3">
            <CopyableValue value={info.txtName} label="TXT name" />
          </TableCell>
          <TableCell className="px-3">
            <CopyableValue value={info.txtValue} label="TXT value" />
          </TableCell>
          <TableCell className="px-3 text-center">
            <span className={`text-xs font-medium ${dnsStatusBadgeClass(info.status || "pending")}`}>
              {info.status === "verified" ? "VALID" : "PENDING"}
            </span>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
