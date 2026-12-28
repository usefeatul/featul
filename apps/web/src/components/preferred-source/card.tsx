import { GoogleIcon } from "@featul/ui/icons/google"
import { cn } from "@featul/ui/lib/utils"
import { cardClass } from "@/components/landing/shared"
import { PreferredSourceButton } from "@/components/preferred-source/button"

export function PreferredSourceCard() {
  return (
    <aside className="mt-10 w-full" aria-label="Preferred source on Google">
      <section className={cn(cardClass, "flex min-w-0 flex-col gap-3 p-5 sm:p-6")}>
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-foreground [&_svg]:size-4">
          <GoogleIcon aria-hidden />
          See us more often in Google
        </h2>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="min-w-0 flex-1 text-sm leading-6 text-muted-foreground wrap-break-word">
            One click marks Featul as a preferred source, so our articles sit
            higher in your Top Stories, AI Mode, and AI Overviews.
          </p>
          <PreferredSourceButton className="w-full shrink-0 sm:w-auto" />
        </div>
      </section>
    </aside>
  )
}
