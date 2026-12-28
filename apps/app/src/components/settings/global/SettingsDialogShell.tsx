"use client"

import React from "react"
import { Dialog, DialogContent, DialogHeader, DialogInner, DialogTitle, DialogDescription } from "@featul/ui/components/dialog"

import { cn } from "@featul/ui/lib/utils"

type DialogWidth = "default" | "wide" | "widest" | "xl" | "xxl"

const BASE_WIDTH_PX: Record<DialogWidth, number> = {
  default: 480,
  wide: 560,
  widest: 720,
  xl: 820,
  xxl: 1400,
}

type SettingsDialogShellProps = {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: string
  description?: string
  /** "default" matches 450/380, "wide" matches 520/420, "widest" matches 680/800, "xl" matches 900/960, "xxl" matches 1040/1120 */
  width?: DialogWidth
  offsetY?: string | number
  icon?: React.ReactNode
  /** Controls shown in place of the title, which stays readable to screen readers. */
  headerContent?: React.ReactNode
  onOpenAutoFocus?: (event: Event) => void
  /** When false, overlay / outside pointer events do not dismiss the dialog (close button and Escape still do). */
  dismissOnOutside?: boolean
  /** Merged onto DialogContent (e.g. taller max-height for image previews). */
  contentClassName?: string
  /** Merged onto DialogInner (e.g. drop default padding so a footer can span the inner surface). */
  innerClassName?: string
  /** Rendered inside the dialog shell, outside DialogInner (e.g. side nav). */
  aside?: React.ReactNode
  children: React.ReactNode
}

export function SettingsDialogShell({
  open,
  onOpenChange,
  title,
  description,
  width = "default",
  offsetY = "50%",
  icon,
  headerContent,
  onOpenAutoFocus,
  dismissOnOutside = true,
  contentClassName,
  innerClassName,
  aside,
  children,
}: SettingsDialogShellProps) {
  const styleWidth = {
    width: `min(${width === "xxl" ? "calc(100vw - 8rem)" : "92vw"}, ${BASE_WIDTH_PX[width]}px)`,
    maxWidth: "none" as const,
  }

  const topValue = typeof offsetY === "number" ? `${offsetY}%` : offsetY
  const positionStyle: React.CSSProperties & { ["--tw-translate-y"]?: string } = {
    top: topValue,
    ["--tw-translate-y"]: `-${topValue}`,
  }

  const header = (
    <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-0">
      <DialogTitle
        className={cn(
          "flex items-center gap-2 px-2 mt-0.5 py-1.5 text-sm font-normal",
          headerContent ? "sr-only" : undefined,
        )}
      >
        {icon}
        {title}
      </DialogTitle>
      {headerContent ? <div className="flex min-h-8 items-center">{headerContent}</div> : null}
    </DialogHeader>
  )

  const body = (
    <DialogInner className={cn("flex min-h-0 flex-1 flex-col overflow-hidden", innerClassName)}>
      {description ? (
        <DialogDescription className="mb-2 shrink-0 text-sm">
          {description}
        </DialogDescription>
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </DialogInner>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        fluid
        style={{ ...styleWidth, ...positionStyle }}
        className={cn(
          "flex max-h-[min(92dvh,680px)] max-w-none flex-col overflow-hidden sm:max-w-none",
          contentClassName,
        )}
        onOpenAutoFocus={onOpenAutoFocus}
        onPointerDownOutside={(event) => {
          if (!dismissOnOutside) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          if (!dismissOnOutside) event.preventDefault()
        }}
        onFocusOutside={(event) => {
          if (!dismissOnOutside) event.preventDefault()
        }}
      >
        {header}
        {body}
        {aside}
      </DialogContent>
    </Dialog>
  )
}
