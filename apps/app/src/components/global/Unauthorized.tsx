"use client"

import React from "react"
import { Button } from "@featul/ui/components/button"
import StatusScene from "@/components/global/StatusScene"

export default function UnauthorizedWorkspace({ slug, fallbackSlug }: { slug: string; fallbackSlug?: string | null }) {
  return (
    <StatusScene
      illustration="locked"
      title="Not authorized"
      description={
        <>
          You don’t have access to <span className="break-all font-mono">{slug}</span>.
        </>
      }
    >
      <Button asChild variant="default" size="lg" className="h-11 w-full sm:w-auto">
        {fallbackSlug ? (
          <a href={`/workspaces/${fallbackSlug}`}>Go to my workspace</a>
        ) : (
          <a href="/workspaces/new">Create a workspace</a>
        )}
      </Button>
    </StatusScene>
  )
}
