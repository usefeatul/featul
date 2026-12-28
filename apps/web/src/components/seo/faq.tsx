import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@featul/ui/components/accordion";
import { sectionTitleClass } from "./section";

/** FAQ laid out like the landing page: heading on the left, underlined questions on the right. */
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

      <Accordion type="single" collapsible className="w-full lg:max-w-175">
        {items.map((faq, i) => {
          const id = `${idPrefix}-${i + 1}`;

          return (
            <AccordionItem
              key={id}
              id={id}
              value={id}
              className="scroll-mt-24 border-b border-foreground/15 last:border-b"
            >
              <AccordionTrigger className="group cursor-pointer items-center gap-6 py-6 text-left font-[family-name:var(--font-bricolage)] text-xl font-semibold leading-7 !no-underline [font-variation-settings:'wdth'_85,'opsz'_48] hover:text-primary hover:!no-underline sm:text-2xl sm:leading-8 [&>svg]:hidden">
                <span>{faq.question}</span>
                <span
                  aria-hidden
                  className="shrink-0 font-sans text-[28px] font-light leading-8"
                >
                  <span className="group-data-[panel-open]:hidden">+</span>
                  <span className="hidden group-data-[panel-open]:inline">
                    −
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="max-w-160 text-base leading-7 text-muted-foreground sm:text-[17px]">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
