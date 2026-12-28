"use client"

import React from "react"
import { cn } from "@featul/ui/lib/utils"
import type { TocItem } from "@/lib/toc"

/** "On this page" outline that follows the reader's scroll position, as on help articles. */
export function DocsToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = React.useState(items[0]?.id ?? "")
  const top = Math.min(...items.map((h) => h.level))

  React.useEffect(() => {
    if (items.length === 0) return
    let frame = 0
    const update = () => {
      frame = 0
      let current = items[0]!.id
      for (const h of items) {
        const el = document.getElementById(h.id)
        if (el && el.getBoundingClientRect().top <= 120) current = h.id
      }
      // At the very bottom the last short sections can never reach the line.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = items[items.length - 1]!.id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [items])

  if (items.length === 0) return null

  return (
    <nav aria-label="On this page">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-foreground">On this page</p>
      <ul className="space-y-0.5 border-l-[1.5px] border-border">
        {items.map((h) => {
          const isActive = h.id === active
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  document.getElementById(h.id)?.scrollIntoView({ behavior: "smooth", block: "start" })
                  history.replaceState(null, "", `#${h.id}`)
                  setActive(h.id)
                }}
                style={{ paddingLeft: `${0.75 + (h.level - top) * 0.75}rem` }}
                className={cn(
                  "-ml-[1.5px] block border-l-2 py-1 pr-2 text-[13px] leading-5 transition-colors",
                  isActive
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {h.text}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
