"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@featul/ui/components/accordion";
import { printClass, printStyle } from "@/components/landing/print";
import { Sand } from "@/components/landing/sand";
import { displayClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

type FaqAccordionProps = {
  items: FaqItem[];
  title: string;
  description?: string;
  limit?: number;
};

export function FaqAccordion({
  items,
  title,
  description,
  limit,
}: FaqAccordionProps) {
  const visibleItems = limit ? items.slice(0, limit) : items;

  return (
    <>
      <div className="text-left">
        <h2 className={cn(displayClass, "text-balance text-4xl leading-[1.02] tracking-[-0.025em] text-[#0B1E40] sm:text-5xl")}>
          {title}
        </h2>
      </div>

      <div className="mt-4">
        {description && (
          <p className="max-w-2xl text-accent text-md">{description}</p>
        )}
        {/* One framed card, like the landing FAQ; the open question sits on a sky plate. */}
        <div className={cn(printClass, "mt-6 p-2")} style={printStyle("#DDD3BC", "#5C4A2A40")}>
          <Accordion type="single" collapsible className="w-full">
            {visibleItems.map((item) => (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="group/item relative rounded-[4px] border-b border-[#EFE8D8] last:border-b-0 data-[open]:border-transparent data-[open]:bg-[#BFDEFF] data-[open]:[box-shadow:#FFFFFFA6_0_1.5px_0_inset,#7FB0E8_0_0_0_1px_inset]"
              >
                <div className="hidden group-data-[open]/item:block">
                  <Sand grain="light" />
                </div>
                <AccordionTrigger className="group relative cursor-pointer justify-between gap-6 rounded-[4px] px-4 py-5 text-left text-[17px] font-semibold leading-6 text-[#0B1E40] !no-underline hover:!no-underline sm:px-6 sm:text-lg [&>svg]:hidden">
                  <span>{item.question}</span>
                  <span aria-hidden className="shrink-0 text-2xl leading-6 font-light">
                    <span className="group-data-[panel-open]:hidden">+</span>
                    <span className="hidden group-data-[panel-open]:inline">−</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="relative max-w-190 px-4 sm:px-6">
                  <p className="pb-2 text-left text-base leading-6.5 text-[#27406E]">
                    {item.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </>
  );
}
