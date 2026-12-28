import type { ReactNode } from "react"
import "./surface.css"

/** Scope for the calculator styles in surface.css. */
export default function ToolSurface({ children }: { children: ReactNode }) {
  return <div className="tool-surface">{children}</div>
}
