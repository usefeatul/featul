"use client"
import { cn } from "@featul/ui/lib/utils"
import type { TocItem } from "@/lib/toc"
import { cardClass } from "@/components/landing/shared"
import { useEffect, useRef, useState } from "react"
import { usePrefersReducedMotion } from "../../hooks/motion"
import { ScrollArea } from "@featul/ui/components/scroll-area"
import { useActiveHeading } from "@/hooks/heading"
import { scrollToHeading, scrollToHeadingInContainer, updateUrlHash } from "@/lib/tocutils"

type TableOfContentsProps = {
  items: TocItem[]
  className?: string
  title?: string
  scrollContainerSelector?: string
}

export function TableOfContents({ items, className, title = "Table of content", scrollContainerSelector }: TableOfContentsProps) {
  const activeId = useActiveHeading(items, scrollContainerSelector)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [expanded, setExpanded] = useState(false)
  const navRef = useRef<HTMLDivElement | null>(null)

  // Keep the active link in view by scrolling only the list. `scrollIntoView` would also
  // scroll the page, which jumps the reader down when the outline starts below the fold.
  useEffect(() => {
    if (!activeId || expanded) return
    const viewport = navRef.current?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')
    const link = viewport?.querySelector<HTMLElement>('a[aria-current="page"]')
    if (!viewport || !link) return
    const view = viewport.getBoundingClientRect()
    const row = link.getBoundingClientRect()
    if (row.top < view.top) viewport.scrollTop -= view.top - row.top
    else if (row.bottom > view.bottom) viewport.scrollTop += row.bottom - view.bottom
  }, [activeId, expanded])
  if (!items?.length) return null

  function onAnchorClick(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault()
    if (scrollContainerSelector) {
      scrollToHeadingInContainer(id, prefersReducedMotion, scrollContainerSelector)
    } else {
      scrollToHeading(id, prefersReducedMotion)
    }
    updateUrlHash(id)
  }
  return (
    <nav
      ref={navRef}
      aria-label="Table of contents"
      className={cn(
        cardClass,
        "p-5 text-sm text-muted-foreground",
        className
      )}
       data-component="TableOfContents"
    >
      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-foreground">{title}</div>
      {expanded ? (
        <ul className="space-y-1 list-none pl-0 m-0">
          {items.map((item) => (
            <li key={item.id} className={cn("leading-snug text-left")}> 
              <a
                href={`#${item.id}`}
                onClick={(e) => onAnchorClick(e, item.id)}
                className={cn(
                  "block border-l-2 border-transparent py-1 pl-3 text-left text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  item.level === 2 ? "" : "pl-6",
                  activeId === item.id && "border-primary text-foreground font-medium"
                )}
                aria-current={activeId === item.id ? "page" : undefined}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <ScrollArea className={cn("pr-1", items.length > 5 && "h-[9rem]")}>
          <ul className="space-y-1 list-none pl-0 m-0">
            {items.map((item) => (
              <li key={item.id} className={cn("leading-snug text-left")}> 
                <a
                  href={`#${item.id}`}
                  onClick={(e) => onAnchorClick(e, item.id)}
                  className={cn(
                    "block border-l-2 border-transparent py-1 pl-3 text-left text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                    item.level === 2 ? "" : "pl-6",
                    activeId === item.id && "border-primary text-foreground font-medium"
                  )}
                  aria-current={activeId === item.id ? "page" : undefined}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
      {items.length > 5 && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-semibold text-muted-foreground hover:text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-md"
            aria-expanded={expanded}
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        </div>
      )}
    </nav>
  )
}
