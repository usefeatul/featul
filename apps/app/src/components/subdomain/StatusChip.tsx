import StatusIcon from "@/components/requests/StatusIcon"
import { statusLabel } from "@/lib/roadmap"
import { cn } from "@featul/ui/lib/utils"

/** Label colours match the fills baked into each status icon. */
const TEXT: Record<string, string> = {
  planned: "text-[#6E6E73]",
  progress: "text-[#C39116]",
  review: "text-[#4A86F0]",
  completed: "text-[#4CAD3A]",
  closed: "text-[#CF5450]",
  pending: "text-[#8C8A36]",
}

/** "In progress" and "In review" read as the portal's rail does; the rest as usual. */
export function portalStatusLabel(status?: string | null) {
  const key = (status || "pending").toLowerCase()
  return key === "progress" ? "In progress" : key === "review" ? "In review" : statusLabel(key)
}

/** Roadmap status as the status icon plus a coloured label, no pill. */
export function StatusChip({ status, className }: { status?: string | null; className?: string }) {
  const key = (status || "pending").toLowerCase()
  const label = portalStatusLabel(key)
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", TEXT[key] || TEXT.pending, className)}>
      <StatusIcon status={key} className="size-3.5 shrink-0" />
      {label}
    </span>
  )
}
