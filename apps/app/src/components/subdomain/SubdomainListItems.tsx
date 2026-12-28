"use client"

import type { ReactNode } from "react"

export function SubdomainListItems({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>
}
