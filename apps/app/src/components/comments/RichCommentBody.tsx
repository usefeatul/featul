"use client"

import React from "react"
import { parseCommentMarkdown, renderCommentHtml, type JSONContent } from "@featul/editor"
import { matchKnownMentions } from "@featul/api/shared/mentions"
import { cn } from "@featul/ui/lib/utils"

/** Turn known `@Name` text into mention nodes, outside code. */
function withMentions(node: JSONContent, names: string[]): JSONContent {
  if (!node.content) return node
  const content: JSONContent[] = []
  for (const child of node.content) {
    const isCode = child.marks?.some((mark) => mark.type === "code")
    if (child.type !== "text" || !child.text || isCode) {
      content.push(withMentions(child, names))
      continue
    }
    const text = child.text
    let last = 0
    for (const match of matchKnownMentions(text, names)) {
      if (match.start > last) content.push({ ...child, text: text.slice(last, match.start) })
      content.push({ type: "mention", attrs: { id: match.name, label: match.value.replace(/^@/, "") } })
      last = match.end
    }
    if (last === 0) content.push(child)
    else if (last < text.length) content.push({ ...child, text: text.slice(last) })
  }
  return { ...node, content }
}

const SHELL_LANGUAGES = new Set(["bash", "sh", "shell", "zsh", "console", "terminal"])
const COMMAND = /^(?:npx|npm|pnpm|yarn|bun|bunx|git|curl|wget|brew|pip3?|docker|kubectl|cd|ls|sudo|node|deno|cargo|go|make|python3?|gh|vercel|turbo)\b/

const COPY_ICON =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" stroke-width="2"/></svg>'
const COPIED_ICON =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true"><path d="m5 12 5 5 9-10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

/** Give each code block a copy button, and mark one-line shell commands so they get a "$". */
function decorateCodeBlocks(root: HTMLElement) {
  for (const pre of Array.from(root.querySelectorAll("pre"))) {
    if (pre.querySelector(".comment-code-copy")) continue
    const code = pre.querySelector("code")
    const text = (code?.textContent ?? pre.textContent ?? "").replace(/\n$/, "")
    const language = /language-(\w+)/.exec(code?.className ?? "")?.[1]?.toLowerCase()
    const oneLine = !text.trim().includes("\n")
    if (oneLine && ((language && SHELL_LANGUAGES.has(language)) || (!language && COMMAND.test(text.trim())))) {
      pre.dataset.command = ""
    }

    const button = document.createElement("button")
    button.type = "button"
    button.className = "comment-code-copy"
    button.setAttribute("aria-label", "Copy code")
    button.title = "Copy"
    button.innerHTML = COPY_ICON
    let reset: ReturnType<typeof setTimeout> | undefined
    button.addEventListener("click", (event) => {
      event.preventDefault()
      event.stopPropagation()
      void navigator.clipboard?.writeText(text).then(() => {
        button.innerHTML = COPIED_ICON
        button.setAttribute("aria-label", "Copied")
        clearTimeout(reset)
        reset = setTimeout(() => {
          button.innerHTML = COPY_ICON
          button.setAttribute("aria-label", "Copy code")
        }, 1500)
      })
    })
    pre.appendChild(button)
  }
}

/** A comment written in the team's rich text editor, rendered from its markdown. */
export default function RichCommentBody({
  content,
  mentions = [],
  className,
}: {
  content: string
  mentions?: string[]
  className?: string
}) {
  const mentionKey = mentions.join("\n")
  const html = React.useMemo(() => {
    const names = mentionKey ? mentionKey.split("\n") : []
    return renderCommentHtml(withMentions(parseCommentMarkdown(content), names))
  }, [content, mentionKey])
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (ref.current) decorateCodeBlocks(ref.current)
  }, [html])

  return (
    <div
      ref={ref}
      className={cn("ProseMirror comment-rich wrap-break-word [&_a]:cursor-pointer", className)}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
