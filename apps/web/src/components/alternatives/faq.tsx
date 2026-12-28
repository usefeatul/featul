"use client";

import { FolderSection } from "@/components/landing/folder-section";
import { FaqAccordion } from "@/components/shared/accordion";
import type { Alternative } from "@/config/alternatives";
import { getAlternativeFaq } from "@/data/alt";
import { FaqColumns } from "./faq-columns";

export default function AlternativeFAQs({ alt }: { alt: Alternative }) {
  const { description, items } = getAlternativeFaq(alt.slug);

  return (
    <FolderSection label="Questions">
      <FaqColumns>
        <FaqAccordion
          title={`FAQs about ${alt.name} alternatives`}
          description={description}
          items={items}
          limit={8}
        />
      </FaqColumns>
    </FolderSection>
  );
}
