"use client"

import React from "react"
import { Button } from "@featul/ui/components/button"
import { EmptyState } from "@featul/ui/components/empty-state";
import { cn } from "@featul/ui/lib/utils"
import { workspaceHost } from "@/config/domain"

export default function EmptyRequests({
  workspaceSlug,
  className = "",
  onClearFilters,
}: {
  workspaceSlug: string;
  className?: string;
  /** Set when a filter is why the list is empty: the same state, offering the way back. */
  onClearFilters?: () => void;
}) {
  const href = `https://${workspaceHost(workspaceSlug)}`

  return (
    <div data-page-empty className={cn("flex flex-1 items-center justify-center", className)}>
      <EmptyState
        className="py-12"
        illustration="requests"
        title={onClearFilters ? "No matching requests" : "No requests yet"}
        description={
          onClearFilters
            ? "Nothing fits these filters. Change them or clear them to see your requests."
            : "Your feedback board is live. Share it with users to start collecting ideas."
        }
      >
        {onClearFilters ? (
          <Button variant="default" onClick={onClearFilters} className="px-5">
            Clear filters
          </Button>
        ) : (
          <Button variant="default" asChild className="px-5">
            <a href={href} target="_blank" rel="noopener noreferrer">
              Open live board
            </a>
          </Button>
        )}
      </EmptyState>
    </div>
  )
}
