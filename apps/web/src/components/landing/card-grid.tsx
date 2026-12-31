import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";
import { cardClass } from "./shared";

const columns = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
};

/** A group of cards: separate framed-print mats, like the landing page's cards. */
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
    <div className={cn("w-full", className)}>
      <List id={id} className={cn("grid grid-cols-1 gap-4 lg:gap-5", columns[cols], listClassName)}>
        {children}
      </List>
    </div>
  );
}

/** One cell of a `CardGrid`. */
export const cellClass = cn(
  cardClass,
  "flex min-w-0 transition-[transform,box-shadow] duration-200 has-[a:hover]:-translate-y-0.5 has-[a:hover]:[box-shadow:#FFFFFF_0_2px_0_inset,#E6DCC6_0_-1.5px_0_inset,#C9BC9F_0_0_0_1px,#5C4A2A1F_0_2px_4px_-2px,#5C4A2A4D_0_26px_40px_-18px] motion-reduce:transform-none",
);

/** The inside of a cell; a link when the cell is clickable. */
export const cellBodyClass = "flex w-full min-w-0 flex-col px-5 py-5 sm:px-6 sm:py-6";

export const cellLinkClass =
  "group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1E40]";

export const cellTitleClass =
  "flex flex-wrap items-center gap-2 text-base font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40] sm:text-[17px]";

export const cellTextClass = "mt-1.5 text-pretty text-[15px] leading-6 text-[#5B6477]";
