import { columnClass } from "@/components/landing/shared";
import { Promotion } from "@/components/shared/promotion";
import { homeCta } from "@/data/home";

export default function CTA() {
  return (
    <section className="relative pb-16 pt-12 sm:pb-20 sm:pt-16" data-component="CTA">
      <div className={columnClass}>
        <Promotion title={homeCta.title} description={homeCta.description} />
      </div>
    </section>
  );
}
