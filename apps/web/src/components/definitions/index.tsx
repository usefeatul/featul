import { FolderSection } from "@/components/landing/folder-section";
import { PageHero } from "@/components/landing/page-hero";
import { DirectoryList } from "@/components/shared/directory-list";
import type { Definition } from "@/types/definitions";

export default function DefinitionsIndex({ items }: { items: Definition[] }) {
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="DefinitionsIndex">
      <PageHero
        eyebrow={`Glossary • ${sorted.length} terms`}
        title="SaaS Metrics Encyclopedia"
        description={<p>Short, practical definitions with formulas and examples. Each term links to tools and related concepts.</p>}
        className="pb-24 sm:pb-28"
      />
      <FolderSection label="All terms" className="mt-0 flex-1">
        <DirectoryList
          idPrefix="definition"
          items={sorted.map((definition) => ({
            href: `/definitions/${definition.slug}`,
            title: definition.name,
            description: definition.short,
          }))}
        />
      </FolderSection>
    </main>
  );
}
