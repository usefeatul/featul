import { FolderSection } from "@/components/landing/folder-section"
import type { Alternative } from "@/config/alternatives"
import { cn } from "@featul/ui/lib/utils"
import { leadClass } from "./section"

export default function AlternativeGuide({ alt }: { alt: Alternative }) {
  if (!alt.guide?.length) return null

  return (
    <FolderSection
      label="Direct answers"
      data-component="AlternativeGuide"
      contentClassName="flex flex-col gap-6"
    >
      <p className={leadClass}>Direct answers before you switch from {alt.name}.</p>

      <div className="divide-y divide-[#0B1E4026] border-t border-[#0B1E4026]">
        {alt.guide.map((section) => (
          <article
            key={section.title}
            className="grid gap-4 py-8 last:pb-0 sm:py-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16"
          >
            <h2 className="text-balance text-2xl font-bold leading-tight tracking-[-0.01em] text-foreground sm:text-3xl">
              {section.title}
            </h2>
            <div className="min-w-0 max-w-3xl">
              {section.answer ? (
                <p className="text-base leading-7 text-foreground sm:leading-8">
                  {section.answer}
                </p>
              ) : null}
              <p
                className={cn(
                  "leading-7 text-muted-foreground",
                  section.answer ? "mt-4 text-sm sm:text-[15px]" : "text-base sm:leading-8",
                )}
              >
                {section.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </FolderSection>
  )
}
