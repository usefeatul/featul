import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@featul/ui/components/accordion";
import { printClass, printStyle } from "@/components/landing/print";
import { Sand } from "@/components/landing/sand";
import { cn } from "@featul/ui/lib/utils";
import { sectionTitleClass } from "./section";

/** FAQ laid out like the landing page: heading on the left, the questions in one framed card on the right. */
export function SeoFaq({
  idPrefix,
  title,
  description,
  items,
}: {
  idPrefix: string;
  title: string;
  description?: string;
  items: { question: string; answer: string }[];
}) {
  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
      <div className="lg:w-100 lg:shrink-0">
        <h2 className={sectionTitleClass}>{title}</h2>
        {description ? (
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
            {description}
          </p>
        ) : null}
      </div>

      <div
        className={cn(printClass, "w-full p-2 lg:max-w-175")}
        style={printStyle("#DDD3BC", "#5C4A2A40")}
      >
        <Accordion type="single" collapsible className="w-full">
          {items.map((faq, i) => {
            const id = `${idPrefix}-${i + 1}`;

            return (
              <AccordionItem
                key={id}
                id={id}
                value={id}
                className="group/item relative scroll-mt-24 rounded-[4px] border-b border-[#EFE8D8] last:border-b-0 data-[open]:border-transparent data-[open]:bg-[#BFDEFF] data-[open]:[box-shadow:#FFFFFFA6_0_1.5px_0_inset,#7FB0E8_0_0_0_1px_inset]"
              >
                <div className="hidden group-data-[open]/item:block">
                  <Sand grain="light" />
                </div>
                <AccordionTrigger className="group relative cursor-pointer items-center gap-6 rounded-[4px] px-4 py-5 text-left text-[17px] font-semibold leading-6 text-[#0B1E40] !no-underline hover:!no-underline sm:px-6 sm:text-lg [&>svg]:hidden">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden
                    className="shrink-0 text-2xl font-light leading-6"
                  >
                    <span className="group-data-[panel-open]:hidden">+</span>
                    <span className="hidden group-data-[panel-open]:inline">
                      −
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="relative max-w-190 px-4 pb-2 text-base leading-6.5 text-[#27406E] sm:px-6">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </div>
  );
}
