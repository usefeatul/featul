import { FolderSection } from "@/components/landing/folder-section";
import { SectionHeading } from "@/components/seo/section";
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
            <span className="rounded-lg bg-white/70 px-3 py-1.5 text-sm font-semibold text-[#0B1E40] [box-shadow:#FFFFFF_0_1.5px_0_inset,#DDD3BC_0_0_0_1px]">
              {useCases.length} guide{useCases.length === 1 ? "" : "s"}
            </span>
          }
        />
        <div className="mt-10">
          <UseCasesList items={useCases} />
        </div>
      </FolderSection>
    </main>
  );
}
