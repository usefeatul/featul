import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { SkyDashboardFrame } from "@/components/layout/sky-banner";

const columns = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
};

/** A group of cards: one framed panel split into cells by hairlines. */
export function CardGrid({
  as: List = "ul",
  cols = 3,
  id,
  className,
  listClassName,
  children,
}: {
  as?: "ul" | "ol" | "div";
  cols?: 1 | 2 | 3;
  id?: string;
  className?: string;
  listClassName?: string;
  children: ReactNode;
}) {
  return (
    <SkyDashboardFrame className={className}>
      {/* The negative margins hide the last row's and column's lines under the frame. */}
      <div className="overflow-hidden bg-background">
        <List id={id} className={cn("-mb-px -mr-px grid grid-cols-1", columns[cols], listClassName)}>
          {children}
        </List>
      </div>
    </SkyDashboardFrame>
  );
}

/** One cell of a `CardGrid`. */
export const cellClass = "flex min-w-0 border-b border-r border-border";

/** The inside of a cell; a link when the cell is clickable. */
export const cellBodyClass = "flex w-full min-w-0 flex-col px-5 py-5 sm:px-6 sm:py-6";

export const cellLinkClass =
  "group transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

export const cellTitleClass =
  "flex flex-wrap items-center gap-2 text-sm font-medium text-foreground sm:text-base";

export const cellTextClass = "mt-1.5 text-pretty text-sm leading-6 text-accent";
