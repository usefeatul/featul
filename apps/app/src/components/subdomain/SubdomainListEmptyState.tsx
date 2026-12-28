"use client"

import type { ReactNode } from "react"
import { EmptyState } from "@featul/ui/components/empty-state"
import type { IllustrationName } from "@featul/ui/components/illustration"
import { cn } from "@featul/ui/lib/utils"

type SubdomainListEmptyStateProps = {
  title: string
  description?: ReactNode
  children?: ReactNode
  className?: string
  illustration?: IllustrationName
}

export function SubdomainListEmptyState({
  title,
  description,
  children,
  className,
  illustration = "requests",
}: SubdomainListEmptyStateProps) {
  return (
    <div
      data-page-empty
      className={cn("flex flex-1 flex-col items-center justify-center py-12", className)}
    >
      <EmptyState illustration={illustration} title={title} description={description}>
        {children}
      </EmptyState>
    </div>
  )
}
