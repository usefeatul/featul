import Link from "next/link";
import { cardClass, cardHoverClass, focusRingClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

export type PrintListItem = {
  href: string;
  title: string;
  description?: string;
  meta?: string;
};

/** Light chips for the small label next to a card's title, in the colour of the section. */
const chipTones = {
  mint: "bg-[#E2F7ED] text-[#17503A] [box-shadow:#68BF97_0_0_0_1px_inset]",
  yellow: "bg-[#FFF3CF] text-[#4A3A06] [box-shadow:#D4A526_0_0_0_1px_inset]",
  sky: "bg-[#E3F0FF] text-[#27406E] [box-shadow:#7FB0E8_0_0_0_1px_inset]",
} as const;

/** A grid of linked framed-print cards, sorted by title. */
export function PrintList({
  items,
  idPrefix,
  tone = "mint",
}: {
  items: PrintListItem[];
  idPrefix: string;
  tone?: keyof typeof chipTones;
}) {
  const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <ul id={`${idPrefix}-list`} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      {sorted.map((item) => (
        <li key={item.href} className="flex min-w-0">
          <Link
            href={item.href}
            className={cn(cardClass, cardHoverClass, focusRingClass, "group flex w-full min-w-0 flex-col gap-2 p-5 sm:p-6")}
          >
            {item.meta ? (
              <span className={cn("mb-1 self-start rounded-lg px-2 py-0.5 text-xs font-semibold leading-5", chipTones[tone])}>
                {item.meta}
              </span>
            ) : null}
            <span className="text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]">{item.title}</span>
            {item.description ? (
              <span className="block text-pretty text-base leading-6.25 text-[#5B6477]">{item.description}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
