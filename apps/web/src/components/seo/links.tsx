/**
 * RelatedLinks - Internal linking component for SEO
 *
 * Displays related pages at the bottom of content pages
 * to build the hub-and-spoke internal linking structure.
 */

import { CardGrid, cellBodyClass, cellClass, cellLinkClass, cellTitleClass } from "@/components/landing/card-grid";
import Link from "next/link";
import type { RelatedLink } from "@/lib/seo/interlink";
import { cn } from "@featul/ui/lib/utils";

interface Props {
  links: RelatedLink[];
  title?: string;
  className?: string;
}

export function RelatedLinks({
  links,
  title = "Related Resources",
  className,
}: Props) {
  if (links.length === 0) return null;

  return (
    <section
      className={cn("border-t-[1.5px] border-border py-8 md:py-12", className)}
    >
      <h2 className="mb-5 text-2xl font-bold sm:text-3xl">{title}</h2>
      <CardGrid>
        {links.map((link, i) => (
          <li key={i} className={cellClass}>
            <Link href={link.href} className={cn(cellBodyClass, cellLinkClass)}>
              <span className={cellTitleClass}>{link.label}</span>
            </Link>
          </li>
        ))}
      </CardGrid>
    </section>
  );
}

export default RelatedLinks;
