"use client"

import React from "react"
import Image from "next/image"
import { toast } from "sonner"
import { getLogoUploadUrl, saveBranding } from "../../../lib/branding/service"
import { setWorkspaceLogo } from "@/lib/branding/store"
import { updateWorkspaceLogoInCache } from "./cache"
import { useQueryClient } from "@tanstack/react-query"
import { BRANDING_UPLOAD_CONTENT_TYPES, BRANDING_LOGO_UPLOAD_MAX_BYTES } from "@featul/api/upload/policy"
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"
import { propertyValueClass } from "../global/properties"

type Props = {
  slug: string
  value?: string
  onChange: (url: string) => void
  disabled?: boolean
}

/** Branding → Logo: the workspace logo, and a click (or a dropped image) changes it. */
export default function LogoUploader({ slug, value = "", onChange, disabled = false }: Props) {
  const queryClient = useQueryClient()
  const [preview, setPreview] = React.useState<string>(value || "")
  const [uploading, setUploading] = React.useState(false)

  React.useEffect(() => {
    setPreview(value || "")
  }, [value])

  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const pick = () => {
    if (disabled) return
    inputRef.current?.click()
  }

  const onFile = async (file: File) => {
    if (disabled) {
      toast.error("You don’t have permission to change logo")
      return
    }
    if (!BRANDING_UPLOAD_CONTENT_TYPES.includes(file.type as (typeof BRANDING_UPLOAD_CONTENT_TYPES)[number])) {
      toast.error("Unsupported file type")
      return
    }
    if (file.size > BRANDING_LOGO_UPLOAD_MAX_BYTES) {
      toast.error("File too large")
      return
    }
    const previousLogo = value || ""
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : ""
      setPreview(dataUrl)
      if (dataUrl) setWorkspaceLogo(slug, dataUrl)
    }
    reader.readAsDataURL(file)
    const toastId = toast.loading("Uploading logo…")
    setUploading(true)
    try {
      const { uploadUrl, publicUrl } = await getLogoUploadUrl(slug, file.name, file.type, file.size)
      const res = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      })
      if (!res.ok) throw new Error("Upload failed")
      toast.loading("Saving…", { id: toastId })
      const result = await saveBranding(slug, { logoUrl: publicUrl })
      if (!result.ok) throw new Error(result.message || "Save failed")
      setWorkspaceLogo(slug, publicUrl)
      try {
        updateWorkspaceLogoInCache(queryClient, slug, publicUrl)
      } catch {
        // ignore cache errors
      }
      onChange(publicUrl)
      captureAnalyticsEvent(analyticsEvents.logoUploaded, {
        workspace_slug: slug,
        file_type: file.type || "unknown",
        file_size_bytes: file.size,
      })
      toast.success("Logo updated", { id: toastId })
    } catch (error: unknown) {
      setPreview(previousLogo)
      setWorkspaceLogo(slug, previousLogo)
      const message = error instanceof Error && error.message ? error.message : "Failed to upload"
      toast.error(message, { id: toastId })
    } finally {
      setUploading(false)
    }
  }

  const onInputChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const f = e.currentTarget.files?.[0]
    if (f) void onFile(f)
  }

  const onDrop: React.DragEventHandler<HTMLButtonElement> = (e) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) void onFile(f)
  }

  const onDragOver: React.DragEventHandler<HTMLButtonElement> = (e) => {
    e.preventDefault()
  }

  // The logo, then "Click to change", like Account's Photo; a dropped image works too.
  return (
    <>
      <button
        type="button"
        onClick={pick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        disabled={disabled || uploading}
        aria-label="Change workspace logo"
        className={cn(propertyValueClass, "gap-2.5")}
      >
        <span className="relative size-7 shrink-0 overflow-hidden rounded-[7px] bg-[#F1F1EF] ring-1 ring-[#37352F]/[0.09] dark:bg-[#252525] dark:ring-white/[0.09]">
          {preview ? (
            <Image
              src={preview}
              alt=""
              fill
              sizes="28px"
              className="object-cover"
              unoptimized
              loader={({ src }) => src}
            />
          ) : null}
        </span>
        <span className={notion.label}>{uploading ? "Uploading…" : "Click to change"}</span>
      </button>
      <input ref={inputRef} type="file" accept={BRANDING_UPLOAD_CONTENT_TYPES.join(",")} className="hidden" onChange={onInputChange} />
    </>
  )
}
