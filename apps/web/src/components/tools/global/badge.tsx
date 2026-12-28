"use client";

import React from "react";
import { Badge } from "@featul/ui/components/badge";

type Status = "Low" | "Moderate" | "Strong";

export function getStatusBadgeProps(status: Status) {
  const base = "px-2.5 h-6 text-xs font-semibold rounded-full border-[1.5px]";
  if (status === "Low") {
    return {
      variant: "outline" as const,
      className: `${base} bg-[#F0EBDD] text-[#4A5670] border-[#D8CFB8]`,
    };
  }
  if (status === "Moderate") {
    return {
      variant: "outline" as const,
      className: `${base} bg-[#FFD86B] text-[#2A1D00] border-[#D4A526]`,
    };
  }
  // Strong
  return {
    variant: "outline" as const,
    className: `${base} bg-[#ABE8CB] text-[#06301F] border-[#68BF97]`,
  };
}

export default function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const { variant, className: derivedClassName } = getStatusBadgeProps(status);
  return (
    <Badge variant={variant} className={[derivedClassName, className].filter(Boolean).join(" ")}>
      {status}
    </Badge>
  );
}