import type { ReactNode } from "react"
import { FolderSection } from "@/components/landing/folder-section"

/**
 * A calculator's long-form explainer, as its own folder section straight on the section colour.
 * The tools render it inside the page column, so it breaks out to the full width of the page.
 * The top padding leaves room for the section's tab, which rises 52px above its edge.
 */
export default function ToolGuide({ children }: { children: ReactNode }) {
  return (
    <div className="mx-[calc(50%-50vw)] pt-20" data-component="ToolGuide">
      <FolderSection label="Guide" surface="mint">
        {children}
      </FolderSection>
    </div>
  )
}
