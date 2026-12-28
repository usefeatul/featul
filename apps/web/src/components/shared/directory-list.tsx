import { CardGrid, cellBodyClass, cellClass, cellLinkClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";

export type DirectoryListItem = {
  href: string;
  title: string;
  description?: string;
  meta?: string;
};

export function DirectoryList({
  items,
  idPrefix,
}: {
  items: DirectoryListItem[];
  idPrefix: string;
}) {
  const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title));

  // One even grid: letter groups left most rows nearly empty on these short lists.
  return (
    <CardGrid id={`${idPrefix}-list`}>
      {sorted.map((item) => (
        <li key={item.href} className={cellClass}>
          <Link href={item.href} className={cn(cellBodyClass, cellLinkClass)}>
            <span className={cellTitleClass}>
              {item.title}
              {item.meta ? (
                <span className="text-[11px] font-medium text-accent">{item.meta}</span>
              ) : null}
            </span>
            {item.description ? (
              <span className={cn("block", cellTextClass)}>{item.description}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </CardGrid>
  );
}
