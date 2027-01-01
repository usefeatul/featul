"use client"

import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Button } from "@featul/ui/components/button"
import { Popover, PopoverTrigger, PopoverContent, PopoverList, PopoverListItem } from "@featul/ui/components/popover"
import { DropdownIcon } from "@/components/global/icons";
import { BRANDING_COLORS } from "../../../types/colors"
import type { ColorOption } from "../../../types/colors"

export default function ColorPicker({ valueHex, onSelect, disabled }: { valueHex: string; onSelect: (c: ColorOption) => void; disabled?: boolean }) {
  const selected = BRANDING_COLORS.find((c) => c.primary.toLowerCase() === valueHex.trim().toLowerCase())

  return (
    <Popover>
      <ActionTooltip label="Brand color">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="selector"
            size="sm"
            aria-label="Brand color"
            className="h-8 gap-1.5 px-2.5 text-xs font-medium"
            disabled={disabled}
          >
            <span className="size-4 rounded-lg border" style={{ background: valueHex }} />
            <DropdownIcon className="size-3" />
          </Button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list className="w-fit">
        <PopoverList className="max-h-60 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {BRANDING_COLORS.map((c) => (
            <PopoverListItem
              key={c.key}
              role="menuitemradio"
              aria-checked={selected?.key === c.key}
              onClick={() => !disabled && onSelect(c)}
            >
              <span className="size-4 rounded-lg border" style={{ background: c.primary }} />
              <span className="text-sm">{c.name}</span>
              {selected?.key === c.key ? <span className="ml-auto text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  )
}
