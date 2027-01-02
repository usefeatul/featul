/** A few words around the sentence that best matches a question, to show where an answer came from. */
export type HelpPassage = { before: string; quote: string; after: string };

const STOP = new Set([
  "the", "and", "for", "are", "can", "how", "what", "when", "where", "why", "who", "does", "did", "with",
  "you", "your", "my", "our", "this", "that", "from", "into", "about", "have", "has", "was", "were", "will",
  "would", "should", "could", "there", "their", "them", "then", "than", "but", "not", "any", "all", "get", "use",
]);

const MAX_QUOTE = 260;
const MAX_CONTEXT = 110;

function words(text: string) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length >= 3 && !STOP.has(w));
}

function sentences(text: string) {
  return text
    .split(/\n+/)
    .flatMap((block) => block.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"“(])/u))
    .map((s) => s.trim())
    .filter(Boolean);
}

const BLOCKS = new Set(["paragraph", "heading", "listItem", "taskItem", "tableCell", "tableHeader", "codeBlock", "blockquote", "callout", "detailsSummary"]);

/** An article's text with a line break after each block, so a heading or table cell never runs into the next sentence. */
export function helpPlainTextWithBlocks(content: unknown): string | null {
  let root = content;
  if (typeof root === "string") {
    const trimmed = root.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
    try {
      root = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!root || typeof root !== "object") return null;
  let out = "";
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const { type, text, content: children } = node as { type?: string; text?: unknown; content?: unknown };
    if (typeof text === "string") out += text;
    if (type === "hardBreak") out += "\n";
    if (Array.isArray(children)) for (const child of children) visit(child);
    if (type && BLOCKS.has(type)) out += "\n";
  };
  if (Array.isArray(root)) root.forEach(visit);
  else visit(root);
  return out.replace(/[ \t]+/g, " ").replace(/ *\n+ */g, "\n").trim();
}

function clip(text: string, max: number, from: "start" | "end") {
  if (text.length <= max) return text;
  if (from === "end") {
    const cut = text.slice(0, max);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).trimEnd()}…`;
  }
  const cut = text.slice(text.length - max);
  return `…${cut.slice(Math.max(cut.indexOf(" "), 0)).trimStart()}`;
}

/**
 * The sentence in an article that shares the most words with the question (a word stem counts),
 * with the sentence on either side as faded context. Null when the article has no text.
 */
export function pickHelpPassage(question: string, text: string): HelpPassage | null {
  const list = sentences(text);
  if (list.length === 0) return null;
  const terms = [...new Set(words(question))];
  const stems = terms.map((t) => t.slice(0, Math.max(4, t.length - 2)));

  let best = 0;
  let bestScore = 0;
  list.forEach((sentence, index) => {
    const own = words(sentence);
    const score = stems.reduce((sum, stem) => sum + (own.some((w) => w.startsWith(stem)) ? 1 : 0), 0);
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });

  return {
    before: best > 0 ? clip(list[best - 1]!, MAX_CONTEXT, "start") : "",
    quote: clip(list[best]!, MAX_QUOTE, "end"),
    after: best < list.length - 1 ? clip(list[best + 1]!, MAX_CONTEXT, "end") : "",
  };
}
