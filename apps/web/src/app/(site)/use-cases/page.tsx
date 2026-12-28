import { FolderSection } from "@/components/landing/folder-section";
import { CountPill, SectionHeading } from "@/components/seo/section";
import type { Metadata } from "next";
import { getAllUseCasesForIndex } from "@/types/scenarios";
import { UseCasesIndexHero } from "@/components/use-cases/index";
import UseCasesList from "@/components/use-cases/list";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Use Cases | Product Feedback & Roadmap Guides",
  description:
    "Explore practical Featul use cases: centralize product feedback, run transparent roadmaps, and keep customers in the loop with changelogs.",
  path: "/use-cases",
});

export default function UseCasesIndexPage() {
  const useCases = getAllUseCasesForIndex();

  return (
    <main className="min-h-screen overflow-x-clip">
      <UseCasesIndexHero />
      <FolderSection label="Use cases" surface="yellow">
        <SectionHeading
          title="Guides for real product teams"
          description="Scenario-based walkthroughs for feedback, roadmaps, growth, and customer success."
          aside={
            <CountPill>
              {useCases.length} guide{useCases.length === 1 ? "" : "s"}
            </CountPill>
          }
        />
        <div className="mt-10">
          <UseCasesList items={useCases} />
        </div>
      </FolderSection>
    </main>
  );
}
