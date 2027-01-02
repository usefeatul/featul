import { describe, expect, test } from "bun:test";
import { helpArticleMarkdown, tiptapToMarkdown } from "./markdown";

const text = (value: string, marks?: Array<{ type: string; attrs?: Record<string, unknown> }>) => ({ type: "text", text: value, marks });
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("tiptapToMarkdown", () => {
  test("headings sit one level under the title, with marks and links inline", () => {
    const md = tiptapToMarkdown(
      doc(
        { type: "heading", attrs: { level: 1 }, content: [text("Set up")] },
        p(text("Open "), text("Settings", [{ type: "bold" }]), text(", then "), text("docs", [{ type: "link", attrs: { href: "https://x.io" } }]), text(" and "), text("npm i", [{ type: "code" }])),
      ),
    );
    expect(md).toBe("## Set up\n\nOpen **Settings**, then [docs](https://x.io) and `npm i`");
  });

  test("lists nest, number from their start and keep task state", () => {
    const item = (...content: unknown[]) => ({ type: "listItem", content });
    const md = tiptapToMarkdown(
      doc(
        { type: "orderedList", attrs: { start: 3 }, content: [item(p(text("One")), { type: "bulletList", content: [item(p(text("Inner")))] }), item(p(text("Two")))] },
        { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [p(text("Done"))] }, { type: "taskItem", attrs: { checked: false }, content: [p(text("Todo"))] }] },
      ),
    );
    expect(md).toBe("3. One\n   - Inner\n4. Two\n\n- [x] Done\n- [ ] Todo");
  });

  test("code, quotes, tables, figures and embeds", () => {
    const cell = (type: string, value: string) => ({ type, content: [p(text(value))] });
    const md = tiptapToMarkdown(
      doc(
        { type: "codeBlock", attrs: { language: "ts" }, content: [text("const a = 1;")] },
        { type: "blockquote", content: [p(text("Note"))] },
        { type: "table", content: [{ type: "tableRow", content: [cell("tableHeader", "Plan"), cell("tableHeader", "Price")] }, { type: "tableRow", content: [cell("tableCell", "Pro"), cell("tableCell", "$9")] }] },
        { type: "figure", attrs: { src: "https://img/a.png", alt: "Board", caption: "The board" } },
        { type: "youtube", attrs: { src: "https://youtu.be/x" } },
        { type: "horizontalRule" },
      ),
    );
    expect(md).toBe(
      "```ts\nconst a = 1;\n```\n\n> Note\n\n| Plan | Price |\n| --- | --- |\n| Pro | $9 |\n\n![Board](https://img/a.png)\n*The board*\n\n[Video](https://youtu.be/x)\n\n---",
    );
  });

  test("names who said a quote, but not on a callout", () => {
    const attrs = { author: "Maya Ross", role: "Product lead" };
    const content = [p(text("Nine times."))];
    expect(tiptapToMarkdown(doc({ type: "blockquote", attrs: { ...attrs, variant: "quote" }, content }))).toBe(
      "> Nine times.\n>\n> — Maya Ross, Product lead",
    );
    expect(tiptapToMarkdown(doc({ type: "blockquote", attrs, content }))).toBe("> Nine times.");
  });

  test("keeps heading levels and makes relative links absolute", () => {
    const md = tiptapToMarkdown(
      doc({ type: "heading", attrs: { level: 2 }, content: [text("Options")] }, p(text("See "), text("setup", [{ type: "link", attrs: { href: "/help/articles/setup" } }]))),
      "https://acme.featul.com/",
    );
    expect(md).toBe("## Options\n\nSee [setup](https://acme.featul.com/help/articles/setup)");
  });

  test("escapes Markdown characters in plain text and skips empty paragraphs", () => {
    expect(tiptapToMarkdown(doc(p(text("Use *stars* and [brackets]")), p()))).toBe("Use \\*stars\\* and \\[brackets\\]");
    expect(tiptapToMarkdown(null)).toBe("");
  });
});

describe("helpArticleMarkdown", () => {
  test("title, summary, source and body", () => {
    const md = helpArticleMarkdown({
      title: "Compare plans",
      summary: "What each plan includes.",
      url: "https://acme.featul.com/help/articles/compare-plans",
      updatedAt: "2026-12-30T10:00:00Z",
      content: doc(p(text("Body"))),
    });
    expect(md).toBe(
      "# Compare plans\n\n> What each plan includes.\n\nSource: https://acme.featul.com/help/articles/compare-plans  \nUpdated: 2026-12-30\n\nBody\n",
    );
  });
});
