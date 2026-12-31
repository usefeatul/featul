"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { IconFileTextFilled } from "@tabler/icons-react"
import { Illustration } from "@featul/ui/components/illustration";
import { SearchIcon } from "@featul/ui/icons/search"
import { cn } from "@featul/ui/lib/utils"
import type { DocsArticleLink } from "@/lib/docs"
import { cardClass } from "@/components/landing/shared"
import { docsSectionClass } from "./surface"

const MAX_RESULTS = 8

/** Title hits first, then summary, then section, so the best page sits on top. */
function searchDocs(articles: DocsArticleLink[], query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return []
  return articles
    .map((article) => {
      const title = article.title.toLowerCase()
      const summary = (article.summary ?? "").toLowerCase()
      const section = article.sectionLabel.toLowerCase()
      let score = 0
      for (const term of terms) {
        if (title.includes(term)) score += title.startsWith(term) ? 4 : 3
        else if (summary.includes(term)) score += 2
        else if (section.includes(term)) score += 1
        else return null
      }
      return { article, score }
    })
    .filter((hit): hit is { article: DocsArticleLink; score: number } => hit !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((hit) => hit.article)
}

/** Docs search, the help center's: filters as you type, arrow keys to move, Enter to open, `/` to focus. */
export function DocsSearch({
  articles,
  size = "lg",
  className,
}: {
  articles: DocsArticleLink[]
  size?: "lg" | "sm"
  className?: string
}) {
  const router = useRouter()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listId = React.useId()
  const [query, setQuery] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(0)

  const trimmed = query.trim()
  const results = React.useMemo(() => searchDocs(articles, trimmed), [articles, trimmed])

  React.useEffect(() => setActive(0), [trimmed])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (/^(input|textarea|select)$/i.test(target.tagName) || target.isContentEditable)) return
      // Only the field the reader can see answers the shortcut.
      if (!inputRef.current?.offsetParent) return
      event.preventDefault()
      inputRef.current.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const choose = (article: DocsArticleLink | undefined) => {
    if (!article) return
    setOpen(false)
    router.push(article.href)
  }

  const showPanel = open && trimmed.length > 0
  const large = size === "lg"

  return (
    <div className={cn("relative w-full", className)}>
      {/* A small label over the field, both on one white sheet. */}
      <div
        className={cn(
          docsSectionClass,
          "p-2 text-left transition-[border-color] focus-within:border-primary",
        )}
      >
        <h2 className="px-2 pb-1.5 pt-1 text-sm font-semibold leading-5 text-foreground [font-family:var(--font-sans)]!">Search docs</h2>
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-[4px] bg-secondary",
            large ? "h-12 px-4" : "h-10 px-3",
          )}
        >
          <SearchIcon size={16} className="shrink-0 text-primary" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label="Search docs"
            value={query}
            placeholder="Type a keyword"
            autoComplete="off"
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setActive((i) => Math.min(i + 1, results.length - 1))
              } else if (e.key === "ArrowUp") {
                e.preventDefault()
                setActive((i) => Math.max(i - 1, 0))
              } else if (e.key === "Enter") {
                e.preventDefault()
                choose(results[active])
              } else if (e.key === "Escape") {
                setOpen(false)
                inputRef.current?.blur()
              }
            }}
            className={cn(
              "min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-foreground shadow-none outline-none ring-0 placeholder:text-muted-foreground focus:ring-0 [&::-webkit-search-cancel-button]:hidden",
              // 16px on phones so iOS Safari doesn't zoom the page when the field is focused.
              large ? "text-base sm:text-[15px]" : "text-base sm:text-sm",
            )}
          />
        </div>
      </div>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className={cn(cardClass, "absolute inset-x-0 top-full z-30 mt-2 overflow-hidden p-1")}
        >
          {results.length === 0 ? (
            <div className="flex flex-col items-center px-3 py-6 text-center text-sm text-muted-foreground">
              <Illustration name="search" className="mb-3" />
              {`No pages match "${trimmed}"`}
            </div>
          ) : (
            results.map((result, index) => (
              <button
                key={result.id}
                type="button"
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(result)}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-2 rounded-md px-2.5 py-2.5 text-left",
                  index === active && "bg-muted",
                )}
              >
                <IconFileTextFilled aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground">{result.title}</span>
                  {result.summary ? (
                    <span className="line-clamp-2 text-xs leading-5 text-muted-foreground">{result.summary}</span>
                  ) : null}
                  <span className="mt-0.5 block text-[11px] font-semibold text-muted-foreground">
                    {result.sectionLabel}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
