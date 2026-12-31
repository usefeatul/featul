import Link from "next/link";
import type { IntegrationEntry } from "@/lib/data/programmatic/matrix";
import { Plate } from "@/components/landing/print";
import { cardClass, cardHoverClass, focusRingClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";
import { COMING_SOON_INTEGRATION_SLUGS, getIntegrationIcon } from "./icons";

const plateTones = ["sky", "apricot", "mint", "lilac", "yellow"] as const;

export default function IntegrationsList({
  items,
}: {
  items: IntegrationEntry[];
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      {items.map((integration, index) => {
        const Icon = getIntegrationIcon(integration.slug);
        const isComingSoon = COMING_SOON_INTEGRATION_SLUGS.has(
          integration.slug,
        );

        return (
          <li key={integration.slug} className="flex min-w-0">
            <Link
              href={`/integrations/${integration.slug}`}
              className={cn(cardClass, cardHoverClass, focusRingClass, "group flex w-full min-w-0 flex-col p-3.5")}
            >
              <Plate tone={plateTones[index % plateTones.length]!} className="flex h-28 items-center justify-center">
                <span className="relative flex size-14 items-center justify-center rounded-[4px] bg-white [box-shadow:#FFFFFF_0_1.5px_0_inset,#05193C1F_0_0_0_1px,#05193C33_0_8px_16px_-8px]">
                  <Icon aria-hidden className="size-7" />
                </span>
              </Plate>
              <div className="flex flex-col gap-2 px-2.5 pb-3 pt-5">
                <h3 className="flex flex-wrap items-center gap-2 text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]">
                  {integration.name}
                  {isComingSoon ? (
                    <span className="rounded-lg bg-[#E3F0FF] px-2 py-0.5 text-xs font-semibold leading-5 tracking-normal text-[#27406E] [box-shadow:#7FB0E8_0_0_0_1px_inset]">
                      Coming soon
                    </span>
                  ) : null}
                </h3>
                <p className="text-pretty text-base leading-6.25 text-[#5B6477]">{integration.description}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
