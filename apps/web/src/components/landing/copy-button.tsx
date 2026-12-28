"use client";

import { useEffect, useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { focusRingClass, yellowButtonClass } from "./shared";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      aria-label="Copy the MCP server URL"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => setCopied(true));
      }}
      className={cn(yellowButtonClass, "h-11 shrink-0 rounded-[9px] px-5 text-[15px]", focusRingClass)}
    >
      <svg aria-hidden width="15" height="15" viewBox="0 0 16 16">
        <path
          d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
