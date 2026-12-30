"use client"

import React from "react"
import { Popover, PopoverContent, PopoverTrigger, PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import { ArrowUpDownIcon } from "@/components/global/icons";
import { Button } from "@featul/ui/components/button"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { buildRequestsUrl } from "@/utils/request"
import { type SortOrder, SORT_OPTIONS } from "@/types/sort"
import { parseRequestFiltersFromSearchParams } from "@/utils/request/filters"
import { filterToolbarButtonClass } from "@/utils/filter/toolbar"
import { ActionTooltip } from "@/components/global/ActionTooltip"

interface SortActionProps {
  className?: string
  /** Text beside the icon, for a toolbar with room to spell it out. */
  label?: string
}

export default function SortAction({ className = "", label }: SortActionProps) {
  const router = useRouter()
  const pathname = usePathname() || "/"
  const searchParams = useSearchParams()
  const [open, setOpen] = React.useState(false)

  const slug = React.useMemo(() => {
    const parts = pathname.split("/")
    return parts[2] || ""
  }, [pathname])

  const currentOrder = React.useMemo(
    () => parseRequestFiltersFromSearchParams(searchParams).order,
    [searchParams]
  )
  const isActive = currentOrder !== "newest"

  const handleOrderChange = React.useCallback((newOrder: SortOrder) => {
    const href = buildRequestsUrl(slug, searchParams, { order: newOrder })
    React.startTransition(() => router.push(href, { scroll: false }))
    setOpen(false)
  }, [slug, searchParams, router])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ActionTooltip label="Sort">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={label ? "plain" : "card"}
            size={label ? "sm" : "icon-sm"}
            aria-label="Sort"
            aria-pressed={isActive}
            className={filterToolbarButtonClass(isActive, className)}
          >
            <ArrowUpDownIcon className="size-4" />
            {label ? <span className="peek-label">{label}</span> : null}
          </Button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list className="min-w-0 w-fit">
        <PopoverList>
          {SORT_OPTIONS.map(({ value, label }) => (
            <PopoverListItem
              key={value}
              role="menuitemradio"
              aria-checked={currentOrder === value}
              onClick={() => handleOrderChange(value)}
            >
              <span className="text-sm">{label}</span>
              {currentOrder === value && <span className="ml-auto text-xs">✓</span>}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  )
}
