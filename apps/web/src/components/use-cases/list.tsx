import type { UseCaseItem } from "@/types/scenarios";
import { PrintList } from "@/components/tools/global/print-list";

export default function UseCasesList({ items }: { items: UseCaseItem[] }) {
  return (
    <PrintList
      idPrefix="use-case"
      tone="yellow"
      items={items.map((useCase) => ({
        href: `/use-cases/${useCase.slug}`,
        title: useCase.cardTitle ?? useCase.name,
        description: useCase.cardDescription ?? useCase.description,
        meta: useCase.badge,
      }))}
    />
  );
}
