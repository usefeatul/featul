import type React from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "./notion";

/** A quiet "nothing here yet" line: dashed icon plus a short label. */
export function EmptyNote({
  icon: Icon,
  children,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm leading-[18px]", notion.faint, className)}>
      <Icon className="size-4 shrink-0 opacity-80" />
      {children}
    </span>
  );
}
