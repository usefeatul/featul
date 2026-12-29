"use client";

import React from "react";
import { parseDescriptionMarkdown, renderDescriptionHtml } from "@featul/editor";
import { cn } from "@featul/ui/lib/utils";

/** The description was written in the rich editor and is stored as markdown. */
export function isMarkdownDescription(metadata: unknown): boolean {
  return Boolean(metadata && typeof metadata === "object" && (metadata as { format?: unknown }).format === "markdown");
}

/** A markdown description, rendered read-only with the editor's own styles. */
export function RichDescriptionBody({ content, className }: { content: string; className?: string }) {
  const html = React.useMemo(() => renderDescriptionHtml(parseDescriptionMarkdown(content)), [content]);
  return (
    <div
      className={cn("ProseMirror description-rich min-w-0 wrap-break-word", className)}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
