/** Compares two versions of an article line by line, the way a reader would see the change. */

import { personLine } from "./markdown";

type Node = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown> | null;
  content?: Node[];
};

export type DocLineKind = "title" | "summary" | "heading" | "paragraph" | "item" | "quote" | "code" | "media";

export type DocLine = {
  kind: DocLineKind;
  text: string;
  /** Heading level, or how deep a list item is nested. */
  level: number;
  /** "•", "2." or a checkbox, for list items. */
  marker?: string;
};

export type DiffLine = DocLine & { change: "same" | "added" | "removed" };

export type VersionText = { title: string; summary: string | null; content: unknown };

function inlineText(node: Node): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  if (node.type === "mention") return `@${String(node.attrs?.label ?? node.attrs?.id ?? "")}`;
  return (node.content ?? []).map(inlineText).join("");
}

function push(lines: DocLine[], line: DocLine) {
  if (line.text.trim()) lines.push({ ...line, text: line.text.trim() });
}

function walk(node: Node, lines: DocLine[], context: { kind?: "quote"; depth: number }) {
  const children = node.content ?? [];
  switch (node.type) {
    case "paragraph":
      push(lines, { kind: context.kind ?? "paragraph", text: inlineText(node), level: 0 });
      return;
    case "heading":
      push(lines, { kind: "heading", text: inlineText(node), level: Number(node.attrs?.level ?? 2) });
      return;
    case "codeBlock":
      for (const row of inlineText(node).split("\n")) {
        if (row.trim()) lines.push({ kind: "code", text: row, level: 0 });
      }
      return;
    case "blockquote":
      children.forEach((child) => walk(child, lines, { ...context, kind: "quote" }));
      push(lines, { kind: "quote", text: personLine(node) && `— ${personLine(node)}`, level: 0 });
      return;
    case "bulletList":
    case "orderedList":
    case "taskList": {
      const start = Number(node.attrs?.start ?? 1);
      children.forEach((item, index) => {
        const [first, ...rest] = item.content ?? [];
        const marker =
          node.type === "orderedList" ? `${start + index}.` : node.type === "taskList" ? (item.attrs?.checked ? "☑" : "☐") : "•";
        push(lines, { kind: "item", text: first ? inlineText(first) : "", level: context.depth, marker });
        rest.forEach((child) => walk(child, lines, { ...context, depth: context.depth + 1 }));
      });
      return;
    }
    case "tableRow":
      push(lines, { kind: "paragraph", text: children.map(inlineText).join(" | "), level: 0 });
      return;
  }
  if (children.length) {
    children.forEach((child) => walk(child, lines, context));
    return;
  }
  // A picture, a video or a divider: named by what it shows.
  if (node.type && node.type !== "doc") {
    const source = node.attrs?.alt || node.attrs?.src || node.type;
    lines.push({ kind: "media", text: String(source), level: 0 });
  }
}

export function docLines({ title, summary, content }: VersionText): DocLine[] {
  const lines: DocLine[] = [];
  push(lines, { kind: "title", text: title, level: 0 });
  push(lines, { kind: "summary", text: summary ?? "", level: 0 });
  if (content && typeof content === "object") walk(content as Node, lines, { depth: 0 });
  return lines;
}

/** Renumbering a list isn't a change, so markers stay out of it. */
const keyOf = (line: DocLine) => `${line.kind}\u0000${line.level}\u0000${line.text}`;

/** Past this many comparisons the two are shown as replaced instead. */
const MAX_CELLS = 4_000_000;

/** Longest common subsequence over lines; removals are listed before the lines that replace them. */
export function diffVersions(before: VersionText | null, after: VersionText): DiffLine[] {
  const next = docLines(after);
  const added = (line: DocLine): DiffLine => ({ ...line, change: "added" });
  const removed = (line: DocLine): DiffLine => ({ ...line, change: "removed" });
  const same = (line: DocLine): DiffLine => ({ ...line, change: "same" });
  if (!before) return next.map(added);
  const prev = docLines(before);

  let head = 0;
  while (head < prev.length && head < next.length && keyOf(prev[head]!) === keyOf(next[head]!)) head += 1;
  let tail = 0;
  while (
    tail < prev.length - head &&
    tail < next.length - head &&
    keyOf(prev[prev.length - 1 - tail]!) === keyOf(next[next.length - 1 - tail]!)
  ) {
    tail += 1;
  }
  const a = prev.slice(head, prev.length - tail);
  const b = next.slice(head, next.length - tail);

  let middle: DiffLine[];
  if (a.length * b.length > MAX_CELLS) {
    middle = [...a.map(removed), ...b.map(added)];
  } else {
    const rows = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        rows[i]![j] =
          keyOf(a[i]!) === keyOf(b[j]!) ? rows[i + 1]![j + 1]! + 1 : Math.max(rows[i + 1]![j]!, rows[i]![j + 1]!);
      }
    }
    middle = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
      if (keyOf(a[i]!) === keyOf(b[j]!)) {
        middle.push(same(b[j]!));
        i += 1;
        j += 1;
      } else if (rows[i + 1]![j]! >= rows[i]![j + 1]!) {
        middle.push(removed(a[i++]!));
      } else {
        middle.push(added(b[j++]!));
      }
    }
    middle.push(...a.slice(i).map(removed), ...b.slice(j).map(added));
  }

  return [...next.slice(0, head).map(same), ...middle, ...next.slice(next.length - tail).map(same)];
}

export function diffStats(lines: DiffLine[]) {
  return {
    added: lines.filter((line) => line.change === "added").length,
    removed: lines.filter((line) => line.change === "removed").length,
  };
}
