"use client";

import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useSettingsPlain } from "./plain";

export default function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const plain = useSettingsPlain();
  if (plain) {
    return (
      <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 flex-1">
          <div className={cn("text-sm", notion.text)}>{label}</div>
          {description ? <div className={cn("mt-0.5 text-[13px] leading-5", notion.label)}>{description}</div> : null}
        </div>
        <div className="flex shrink-0 items-center justify-end gap-1.5">{children}</div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description ? (
          <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</div>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2">{children}</div>
    </div>
  );
}
