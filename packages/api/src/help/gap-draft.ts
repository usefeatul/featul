/** Reading the model's reply for a search gap draft; pure, so it can be tested without a database. */

type DraftReply = { title: string; summary: string; markdown: string };

/** The JSON object in the model's reply, when it has every field. */
export function parseDraft(reply: string): DraftReply | null {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const parsed = JSON.parse(reply.slice(start, end + 1));
    const ok = ["title", "summary", "markdown"].every((key) => typeof parsed?.[key] === "string");
    return ok && parsed.title.trim() && parsed.markdown.trim() ? parsed : null;
  } catch {
    return null;
  }
}

export const headingsOf = (markdown: string) =>
  markdown
    .split("\n")
    .map((line) => /^#{2,3}\s+(.+)$/.exec(line.trim())?.[1]?.trim())
    .filter((heading): heading is string => Boolean(heading))
    .slice(0, 8);
