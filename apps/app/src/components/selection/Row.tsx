import { cn } from "@featul/ui/lib/utils"

/** Row hover/selected styles for a `row-highlight` row. Selection mode overrides default hover. */
export function getSelectableRowClassName(
  isSelecting: boolean,
  isSelected: boolean,
  baseClassName: string,
  hoverClassName = "hover:before:bg-muted/40",
) {
  return cn(
    baseClassName,
    isSelecting && "cursor-pointer select-none",
    isSelecting && !isSelected && "hover:before:bg-muted/20",
    isSelecting && isSelected && "before:bg-muted/45 dark:before:bg-muted/20",
    !isSelecting && cn(hoverClassName, "transition-colors"),
  )
}

export type SelectionToggleMeta = {
  shiftKey?: boolean
}

export type SelectionItemProps = {
  isSelecting?: boolean
  isSelected?: boolean
  onToggle?: (checked: boolean, meta?: SelectionToggleMeta) => void
}
