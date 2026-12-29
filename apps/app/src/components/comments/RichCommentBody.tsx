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

  return (
    <div
      className={cn("ProseMirror comment-rich wrap-break-word [&_a]:cursor-pointer", className)}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
