import type { ReactNode } from "react"
import { FolderSection } from "@/components/landing/folder-section"

/**
 * A calculator's long-form explainer, as its own folder section straight on the section colour.
 * The tools render it inside the page column, so it breaks out to the full width of the page.
 */
export default function ToolGuide({ children }: { children: ReactNode }) {
  return (
    <div className="mx-[calc(50%-50vw)] pt-8" data-component="ToolGuide">
      <FolderSection label="Guide" surface="mint">
        {children}
      </FolderSection>
    </div>
  )
}
