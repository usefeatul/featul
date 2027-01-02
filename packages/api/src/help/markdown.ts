/**
 * A help article as Markdown: what "Copy as Markdown", "View as Markdown" and the "Open in"
 * AI links hand over. Walks the Tiptap document the editor saves (StarterKit, tables, task
 * lists, images, figures, YouTube and X embeds); anything it doesn't know keeps its text.
 */

type Mark = { type: string; attrs?: Record<string, unknown> };
type Node = {
  type?: string;
  text?: string;
  marks?: Mark[];
  attrs?: Record<string, unknown>;
  content?: Node[];
};

const str = (value: unknown) => (typeof value === "string" ? value : "");

/** Where relative links and images point, so the Markdown still works pasted elsewhere. */
let base = "";
const absolute = (href: string) => (base && href.startsWith("/") && !href.startsWith("//") ? base + href : href);

/** Escapes what would otherwise start Markdown syntax inside running text. */
function escapeText(text: string) {
  return text.replace(/([\\`*_[\]<>|])/g, "\\$1");
}

function inline(nodes: Node[] | undefined): string {
  if (!nodes) return "";
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "  \n";
      if (node.type === "mention") return `@${str(node.attrs?.label) || str(node.attrs?.id)}`;
      if (node.type === "image") return image(node);
      if (node.type !== "text") return inline(node.content);
      const marks = node.marks ?? [];
      const code = marks.some((mark) => mark.type === "code");
      let text = code ? `\`${node.text ?? ""}\`` : escapeText(node.text ?? "");
      if (!code && !text.trim()) return text;
      for (const mark of marks) {
        if (mark.type === "bold") text = `**${text}**`;
        else if (mark.type === "italic") text = `*${text}*`;
        else if (mark.type === "strike") text = `~~${text}~~`;
      }
      const link = marks.find((mark) => mark.type === "link");
      const href = absolute(str(link?.attrs?.href));
      return href ? `[${text}](${href})` : text;
    })
    .join("");
}

function image(node: Node) {
  const src = absolute(str(node.attrs?.src));
  return src ? `![${escapeText(str(node.attrs?.alt))}](${src})` : "";
}

/** Who said a quote, as "Name, role". A callout has nobody. */
export function personLine(node: { attrs?: Record<string, unknown> | null }): string {
  if (node.attrs?.variant !== "quote") return "";
  return [node.attrs.author, node.attrs.role].map((part) => str(part).trim()).filter(Boolean).join(", ");
}

/** Indents every line after the first, for the body of a list item. */
function indent(text: string, by: string) {
  return text
    .split("\n")
    .map((line, i) => (i === 0 || !line ? line : by + line))
    .join("\n");
}

function list(node: Node, marker: (i: number, item: Node) => string): string {
  return (node.content ?? [])
    .map((item, i) => {
      const prefix = marker(i, item);
      const body = blocks(item.content, "\n");
      return prefix + indent(body, " ".repeat(prefix.length));
    })
    .join("\n");
}

function table(node: Node): string {
  const rows = (node.content ?? []).map((row) =>
    (row.content ?? []).map((cell) => blocks(cell.content, " ").replace(/\n+/g, " ").replace(/\|/g, "\\|").trim()),
  );
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((row) => row.length));
  const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;
  const [head, ...body] = rows;
  return [line(head ?? []), `| ${Array.from({ length: width }, () => "---").join(" | ")} |`, ...body.map(line)].join("\n");
}

function block(node: Node): string {
  switch (node.type) {
    case "paragraph":
      return inline(node.content);
    case "heading": {
      // The article title is the only "#"; a first-level heading in the body becomes "##".
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 2), 6);
      return `${"#".repeat(level)} ${inline(node.content)}`;
    }
    case "bulletList":
      return list(node, () => "- ");
    case "orderedList": {
      const start = Number(node.attrs?.start) || 1;
      return list(node, (i) => `${start + i}. `);
    }
    case "taskList":
      return list(node, (_, item) => (item.attrs?.checked ? "- [x] " : "- [ ] "));
    case "blockquote": {
      const person = personLine(node);
      return [blocks(node.content), person && escapeText(`— ${person}`)]
        .filter(Boolean)
        .join("\n\n")
        .split("\n")
        .map((line) => (line ? `> ${line}` : ">"))
        .join("\n");
    }
    case "codeBlock": {
      const code = (node.content ?? []).map((child) => child.text ?? "").join("");
      const fence = code.includes("```") ? "~~~" : "```";
      return `${fence}${str(node.attrs?.language)}\n${code}\n${fence}`;
    }
    case "horizontalRule":
      return "---";
    case "image":
      return image(node);
    case "figure": {
      const picture = image(node);
      const caption = str(node.attrs?.caption);
      return caption ? `${picture}\n*${escapeText(caption)}*` : picture;
    }
    case "youtube":
    case "twitter": {
      const src = str(node.attrs?.src);
      return src ? `[${node.type === "youtube" ? "Video" : "Post on X"}](${src})` : "";
    }
    case "table":
      return table(node);
    default:
      return node.content ? blocks(node.content) : inline([node]);
  }
}

function blocks(nodes: Node[] | undefined, separator = "\n\n"): string {
  return (nodes ?? [])
    .map(block)
    .filter((text) => text.trim().length > 0)
    .join(separator);
}

/** The document's body alone; `origin` makes relative links and images absolute. */
export function tiptapToMarkdown(doc: unknown, origin = ""): string {
  if (!doc || typeof doc !== "object") return "";
  base = origin.replace(/\/$/, "");
  try {
    return blocks((doc as Node).content).trim();
  } finally {
    base = "";
  }
}

/** The whole article: its title, its summary, where it lives, then the text. */
export function helpArticleMarkdown(article: {
  title: string;
  summary?: string | null;
  content: unknown;
  url?: string;
  updatedAt?: Date | string | null;
}): string {
  const origin = article.url ? new URL(article.url).origin : "";
  const updated = article.updatedAt ? new Date(article.updatedAt) : null;
  const meta = [
    article.url ? `Source: ${article.url}` : null,
    updated && !Number.isNaN(updated.getTime()) ? `Updated: ${updated.toISOString().slice(0, 10)}` : null,
  ].filter(Boolean);
  return [
    `# ${article.title}`,
    article.summary?.trim() ? `> ${article.summary.trim()}` : null,
    meta.length ? meta.join("  \n") : null,
    tiptapToMarkdown(article.content, origin),
  ]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join("\n\n")
    .concat("\n");
}
