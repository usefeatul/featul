"use client";

import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

/**
 * One integration in the settings window (Paper A · Rows): its name, a short
 * line of help, how it stands as coloured text, and its buttons on the right.
 */
export function IntegrationRow({
  name,
  description,
  state,
  children,
}: {
  name: string;
  description: ReactNode;
  state?: { label: string; tone: "success" | "neutral" | "info" } | null;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-sm", notion.text)}>{name}</span>
          {state ? (
            <span
              className={cn(
                "text-[13px]",
                state.tone === "success"
                  ? "text-[#448361] dark:text-[#6FB38A]"
                  : state.tone === "info"
                    ? "text-[#2383E2] dark:text-[#5B9FE8]"
                    : notion.faint,
              )}
            >
              {state.label}
            </span>
          ) : null}
        </div>
        <div className={cn("mt-0.5 text-[13px] leading-5 wrap-break-word", notion.label)}>{description}</div>
      </div>
      {children ? <div className="flex shrink-0 items-center justify-end gap-1.5">{children}</div> : null}
    </div>
  );
}
