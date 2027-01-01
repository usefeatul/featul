"use client"

import * as React from "react"
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog"

import { cn } from "@featul/ui/lib/utils"
import { useBackgroundScaleLock, useOverlayOpenState } from "@featul/ui/hooks/use-background-scale"
import { buttonVariants } from "@featul/ui/components/button"
import type { VariantProps } from "class-variance-authority"
import {
  modalShellClass,
  modalInnerClass,
  overlayRoundedClass,
  overlayRoundedInnerClass,
} from "@featul/ui/lib/overlay"
import { XMarkIcon } from "@featul/ui/icons/xmark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@featul/ui/components/tooltip"

function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  scaleBackground = true,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Root> & {
  /** Zoom the app out behind the alert dialog while it is open. */
  scaleBackground?: boolean
}) {
  const [isOpen, handleOpenChange] = useOverlayOpenState({ open, defaultOpen, onOpenChange })
  useBackgroundScaleLock(scaleBackground && isOpen)
  return (
    <BaseAlertDialog.Root
      data-slot="alert-dialog"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={handleOpenChange}
      {...props}
    />
  )
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Trigger>) {
  return (
    <BaseAlertDialog.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Portal>) {
  return (
    <BaseAlertDialog.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Backdrop>) {
  return (
    <BaseAlertDialog.Backdrop
      data-slot="alert-dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/20 backdrop-blur-[1px] dark:bg-black/40",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogInner({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-inner"
      className={cn(modalInnerClass, overlayRoundedInnerClass, "px-5 py-6", className)}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Popup> & {
  showCloseButton?: boolean
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <BaseAlertDialog.Popup
        data-slot="alert-dialog-content"
        className={cn(
          modalShellClass,
          overlayRoundedClass,
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-2 duration-200 outline-none sm:max-w-md",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <Tooltip>
            <TooltipTrigger asChild>
              <BaseAlertDialog.Close
                data-slot="alert-dialog-close"
                className="ring-offset-background focus:ring-ring absolute top-3 right-3 rounded-md opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer"
              >
                <XMarkIcon size={14} />
                <span className="sr-only">Close</span>
              </BaseAlertDialog.Close>
            </TooltipTrigger>
            <TooltipContent className="px-2 py-1.5 text-xs font-medium">Close</TooltipContent>
          </Tooltip>
        )}
      </BaseAlertDialog.Popup>
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Title>) {
  return (
    <BaseAlertDialog.Title
      data-slot="alert-dialog-title"
      className={cn("text-lg font-semibold", className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Description>) {
  return (
    <BaseAlertDialog.Description
      data-slot="alert-dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

function AlertDialogAction({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Close> &
  Pick<VariantProps<typeof buttonVariants>, "variant">) {
  return (
    <BaseAlertDialog.Close
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Close>) {
  return (
    <BaseAlertDialog.Close
      className={cn(buttonVariants({ variant: "card" }), className)}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogInner,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
