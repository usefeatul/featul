import React from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeHighlight from "rehype-highlight"
import { DocsCodeBlock } from "./code-block"
import "@featul/editor/styles/editor.css"
import { tableClass, tableWrapClass } from "@/components/landing/shared"
import { cn } from "@featul/ui/lib/utils"

function slugifyHeading(input: string) {
  return input
    .toLowerCase()
    .replace(/&amp;|&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
}

function extractTextFromChildren(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") {
    return String(children)
  }

  if (Array.isArray(children)) {
    return children.map(extractTextFromChildren).join("")
  }

  if (React.isValidElement(children)) {
    const element = children as React.ReactElement
    return extractTextFromChildren((element.props as { children?: React.ReactNode }).children)
  }

  return ""
}

// Element styling (headings, callouts, code...) is the shared content design in
// @featul/editor's editor.css, the same one help articles render with; this only sets the
// reading container. Tables use the marketing site's shared table style instead.
const proseClass = "ProseMirror prose dark:prose-invert max-w-none focus:outline-none"

// The site's card shapes over editor.css (unlayered, so these need `!`): code frames are 8px
// mats with a 4px inset, and quotes are calm sky callouts.
const chromeClass = cn(
  "[&_pre]:rounded-lg! [&_pre]:border-white! [&_pre]:[box-shadow:#FFFFFF_0_1.5px_0_inset,#E6DCC6_0_-1px_0_inset,#DDD3BC_0_0_0_1px,#5C4A2A1F_0_2px_4px_-2px]!",
  "[&_pre_code]:rounded-[4px]!",
  "[&_blockquote]:border-[#BFDEFF]! [&_blockquote]:border-l-[#2F7BD8]! [&_blockquote]:bg-[#EEF6FF]!",
)

// Code blocks use the docs' JetBrains Mono (loaded in the docs layout).
const contentStyle = {
  "--content-mono": "var(--font-docs-code), ui-monospace, SFMono-Regular, Menlo, monospace",
  // The code frame is drawn from --sidebar: warm it to the cream palette.
  "--sidebar": "#F4EFE1",
  "--content-rule": "#E2DAC5",
  // Callouts and images get the 8px card corner.
  "--content-radius": "0.5rem",
} as React.CSSProperties

export function DocsMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="min-w-0 max-w-full">
      <div className={cn(proseClass, chromeClass)} contentEditable={false} style={contentStyle}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
          components={{
            h1: () => null,
            h2: ({ children }) => (
              // Anchor jumps land below the sticky marketing navbar.
              <h2 id={slugifyHeading(extractTextFromChildren(children))} className="scroll-mt-28">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 id={slugifyHeading(extractTextFromChildren(children))} className="scroll-mt-28">
                {children}
              </h3>
            ),
            a: ({ href, children }) => {
              const url = typeof href === "string" ? href : ""
              const isExternal = /^https?:\/\//.test(url)
              return (
                <a
                  href={url}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer nofollow" : undefined}
                >
                  {children}
                </a>
              )
            },
            table: ({ children }) => (
              <div className={cn(tableWrapClass, "not-prose my-7")}>
                <table className={cn(tableClass, "min-w-[30rem]")}>{children}</table>
              </div>
            ),
            // Read the fence language here on the server so the header label hydrates as rendered.
            pre: ({ node, children }) => {
              const code = node?.children[0]
              const classes = code && "properties" in code ? code.properties.className : undefined
              const language = Array.isArray(classes)
                ? classes.map(String).find((c) => c.startsWith("language-"))?.slice("language-".length)
                : undefined
              return <DocsCodeBlock language={language}>{children}</DocsCodeBlock>
            },
          }}
        >
          {markdown}
        </ReactMarkdown>
      </div>
    </div>
  )
}

export type TocItem = {
  id: string
  text: string
  level: 2 | 3
}

export function extractDocsToc(markdown: string): TocItem[] {
  const lines = markdown.split("\n")
  const items: TocItem[] = []

  for (const line of lines) {
    if (line.startsWith("## ")) {
      const text = line.replace(/^##\s+/, "").trim()
      const id = slugifyHeading(text)
      items.push({ id, text, level: 2 })
    } else if (line.startsWith("### ")) {
      const text = line.replace(/^###\s+/, "").trim()
      const id = slugifyHeading(text)
      items.push({ id, text, level: 3 })
    }
  }

  return items
}
