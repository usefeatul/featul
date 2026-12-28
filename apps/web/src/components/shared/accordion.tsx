"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@featul/ui/components/accordion";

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
        <h2 className="font-heading text-balance text-4xl font-bold leading-none sm:text-5xl">
          {title}
        </h2>
      </div>

      <div className="mt-4">
        {description && (
          <p className="max-w-2xl text-accent text-md">{description}</p>
        )}
        <Accordion type="single" collapsible className="w-full">
          {visibleItems.map((item) => (
            <div className="group" key={item.id}>
              <AccordionItem value={item.id} className="border-b border-border px-0 py-2 last:border-b">
                <AccordionTrigger className="font-heading group cursor-pointer justify-between gap-6 text-left text-lg font-semibold !no-underline hover:!no-underline sm:text-xl [&>svg]:hidden">
                  <span>{item.question}</span>
                  <span aria-hidden className="shrink-0 text-2xl leading-none font-normal">
                    <span className="group-data-[panel-open]:hidden">+</span>
                    <span className="hidden group-data-[panel-open]:inline">−</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="max-w-2xl">
                  <p className="text-left text-accent text-md leading-relaxed">
                    {item.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            </div>
          ))}
        </Accordion>
      </div>
    </>
  );
}
