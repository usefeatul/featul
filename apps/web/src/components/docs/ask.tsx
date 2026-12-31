import { ArrowRight } from "lucide-react"
import { Button } from "@featul/ui/components/button"
import { cn } from "@featul/ui/lib/utils"
import { cardClass } from "@/components/landing/shared"
import { LIVE_DEMO_URL } from "@/config/auth"

/** Sends an unanswered question to Featul's own feedback board. */
export function DocsAskButton({ className }: { className?: string }) {
  return (
    <Button
      asChild
      className={cn(
        "gap-2 rounded-[10px] border-0 bg-[#0B1E40] bg-none pl-3.5 pr-1.5 font-semibold text-white shadow-none ring-0 hover:bg-[#0B1E40]/90 hover:text-white",
        className,
      )}
    >
      <a href={LIVE_DEMO_URL} target="_blank" rel="noopener noreferrer">
        Ask on the board
        <span className="flex size-6 items-center justify-center rounded-md bg-white/15">
          <ArrowRight aria-hidden className="size-3.5" strokeWidth={1.5} />
        </span>
      </a>
    </Button>
  )
}

/** Right-rail card on docs pages, the help article's "Still stuck?". */
export function DocsStillStuck() {
  return (
    <div className={cn(cardClass, "p-5")}>
      <h2 className="text-base font-semibold text-foreground [font-family:var(--font-sans)]!">Still stuck?</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        Post it on the board. The team answers there.
      </p>
      <DocsAskButton className="mt-3 h-9 w-full justify-between text-[13px]" />
    </div>
  )
}
