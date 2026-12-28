import type { Metadata } from "next"
import { FolderSection } from "@/components/landing/folder-section"
import CategoryList from "@/components/tools/global/categories"
import ToolsPageShell from "@/components/tools/global/shell"
import { createPageMetadata } from "@/lib/seo"

export const metadata: Metadata = createPageMetadata({
  title: "All Tool Categories - Revenue, retention, feedback",
  description: "Browse tool categories including revenue, retention, and customer feedback calculators.",
  path: "/tools/categories",
})

export default function ToolsCategoriesPage() {
  return (
    <ToolsPageShell
      title="Categories"
      description="Find calculators and templates grouped by topic."
    >
      <FolderSection label="Browse" className="mt-0">
        <CategoryList />
      </FolderSection>
    </ToolsPageShell>
  )
}
