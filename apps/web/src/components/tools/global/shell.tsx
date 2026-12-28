import type { ReactNode } from "react"
import { PageHero } from "@/components/landing/page-hero"

type ToolsPageShellProps = {
  /** Full-width page sections under the header. */
  children: ReactNode
  dataComponent?: string
  eyebrow?: ReactNode
  title?: ReactNode
  description?: ReactNode
  meta?: ReactNode
}

export default function ToolsPageShell({
  children,
  dataComponent,
  eyebrow,
  title,
  description,
  meta,
}: ToolsPageShellProps) {
  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component={dataComponent}>
      <PageHero eyebrow={eyebrow} title={title} description={description} meta={meta} />
      {children}
    </main>
  )
}
