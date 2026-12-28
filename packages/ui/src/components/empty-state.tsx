import type { ReactNode } from "react";

import { cn } from "@featul/ui/lib/utils";
import { Illustration, type IllustrationName } from "./illustration";

/** Illustration, title and one line of help; `children` holds any actions. */
export function EmptyState({
  illustration,
  title,
  description,
  children,
  size,
  className,
}: {
  illustration: IllustrationName;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-4 text-center", className)}>
      <Illustration name={illustration} size={size} className="mb-4" />
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-64 text-balance text-[13px] leading-5 text-muted-foreground">
          {description}
        </p>
      ) : null}
      {children ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}
