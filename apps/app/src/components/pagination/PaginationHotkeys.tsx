"use client"
import { useEffect } from "react"

type Props = {
  onPrev: () => void
  onNext: () => void
  isFirstPage?: boolean
  isLastPage?: boolean
}

export default function PaginationHotkeys({ onPrev, onNext, isFirstPage, isLastPage }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      // An open side peek steps through its own list with these keys.
      if (document.querySelector('[data-peek-door="open"]')) return
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      const editable = (e.target as HTMLElement | null)?.isContentEditable
      if (editable) return
      if (tag === "input" || tag === "textarea" || tag === "select") return

      const key = e.key.toLowerCase()
      if (key === "z" && !isFirstPage) onPrev()
      if (key === "x" && !isLastPage) onNext()
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [onPrev, onNext, isFirstPage, isLastPage])

  return null
}

