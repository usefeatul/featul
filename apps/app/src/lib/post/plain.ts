/**
 * Drop markdown syntax from a description so previews read as text:
 * headings, list markers, quotes, code fences, emphasis, links and dividers.
 */
export function stripMarkdown(value: string): string {
  return value
    .replace(/^```[^\n]*$/gm, "")
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|~~)(.+?)\1/g, "$2")
    .replace(/(^|[^*\w])[*_](\S(?:.*?\S)?)[*_](?=[^*\w]|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1");
}

/** Text for a one-line preview: no HTML, no markdown, single spaces. */
export function previewText(value?: string | null): string {
  if (!value) return "";
  return stripMarkdown(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}
