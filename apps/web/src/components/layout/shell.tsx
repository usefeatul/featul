"use client"

import type { ReactNode } from "react"
import { PageHero } from "@/components/landing/page-hero"
import { columnClass } from "@/components/landing/shared"
import type { ToneName } from "@/components/landing/tones"
import { cn } from "@featul/ui/lib/utils"

type SkyPageShellProps = {
  children: ReactNode
  /** Full-width content after the column. */
  below?: ReactNode
  dataComponent?: string
  eyebrow?: ReactNode
  title?: ReactNode
  description?: ReactNode
  meta?: ReactNode
  headerClassName?: string
  tone?: ToneName
}

export function SkyPageShell({
  children,
  below,
  dataComponent,
  eyebrow,
  title,
  description,
  meta,
  headerClassName,
  tone,
}: SkyPageShellProps) {
  const hasHeader = Boolean(meta || eyebrow || title || description)

  return (
    <main
      className="flex min-h-full flex-1 flex-col overflow-x-clip"
      data-component={dataComponent}
    >
      {hasHeader ? (
        <PageHero
          meta={meta}
          eyebrow={eyebrow}
          title={title}
          description={description}
          tone={tone}
          align={headerClassName?.includes("text-center") ? "center" : "left"}
        />
      ) : null}
      <div className={cn(columnClass, "flex-1 pt-10 sm:pt-14", below ? "pb-0" : "pb-16 sm:pb-20")}>
        {children}
      </div>
      {below ? <div className="relative pb-16 sm:pb-20">{below}</div> : null}
    </main>
  )
}
