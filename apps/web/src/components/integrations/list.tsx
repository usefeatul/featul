import Link from "next/link";
import type { IntegrationEntry } from "@/lib/data/programmatic/matrix";
import { CardGrid, cellBodyClass, cellClass, cellLinkClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import { cn } from "@featul/ui/lib/utils";
import { COMING_SOON_INTEGRATION_SLUGS, getIntegrationIcon } from "./icons";

export default function IntegrationsList({
  items,
}: {
  items: IntegrationEntry[];
}) {
  return (
    <CardGrid>
      {items.map((integration) => {
        const Icon = getIntegrationIcon(integration.slug);
        const isComingSoon = COMING_SOON_INTEGRATION_SLUGS.has(
          integration.slug,
        );

        return (
          <li key={integration.slug} className={cellClass}>
            <Link
              href={`/integrations/${integration.slug}`}
              className={cn(cellBodyClass, cellLinkClass)}
            >
              <Icon aria-hidden className="size-6" />
              <h3 className={cn("mt-4", cellTitleClass)}>
                {integration.name}
                {isComingSoon ? (
                  <span className="text-[11px] font-medium text-accent">
                    Coming soon
                  </span>
                ) : null}
              </h3>
              <p className={cellTextClass}>{integration.description}</p>
            </Link>
          </li>
        );
      })}
    </CardGrid>
  );
}
