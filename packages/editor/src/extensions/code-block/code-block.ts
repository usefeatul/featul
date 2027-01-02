import { mergeAttributes } from "@tiptap/core";
import CodeBlockLowlight, { type CodeBlockLowlightOptions } from "@tiptap/extension-code-block-lowlight";
import { type DOMOutputSpec, DOMSerializer, type Node as ProseMirrorNode } from "@tiptap/pm/model";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { lowlight } from "../../lib/lowlight";
import { CodeBlockView } from "./code-block-view";
import { lineNumbers } from "./languages";

const COPY_BUTTON: DOMOutputSpec = [
  "button",
  { type: "button", class: "featul-code-copy", "aria-label": "Copy code" },
  "Copy",
];
const COPIED_MS = 1500;

/** `copyButton` is for reading views only; the editor's own HTML (getHTML) never carries it. */
function codeBlockSpec(
  node: ProseMirrorNode,
  options: CodeBlockLowlightOptions,
  HTMLAttributes: Record<string, unknown>,
  children: DOMOutputSpec[] | [0],
  copyButton = false,
): DOMOutputSpec {
  const { language, caption } = node.attrs;
  return [
    "div",
    mergeAttributes({ class: "featul-code" }, HTMLAttributes),
    ...(copyButton ? [COPY_BUTTON] : []),
    [
      "pre",
      options.HTMLAttributes,
      ...(node.attrs.lineNumbers
        ? [["span", { class: "featul-code-lines", "aria-hidden": "true" }, lineNumbers(node.textContent)]]
        : []),
      ["code", { class: language ? options.languageClassPrefix + language : null }, ...children],
    ],
    ...(caption ? [["p", { class: "featul-code-caption" }, caption]] : []),
  ] as DOMOutputSpec;
}

const codeElement = (element: Node) =>
  ((element as HTMLElement).querySelector("code") ?? element) as HTMLElement;

const flag = (attribute: string, name: string) => ({
  default: false,
  parseHTML: (element: HTMLElement) => element.hasAttribute(attribute),
  renderHTML: (attributes: Record<string, unknown>) => (attributes[name] ? { [attribute]: "" } : {}),
});

/** Code with syntax highlighting. The frame and both palettes are in styles/content.css and editor.css. */
export const CodeBlock = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      language: {
        default: this.options.defaultLanguage,
        parseHTML: (element: HTMLElement) => {
          const prefix = this.options.languageClassPrefix ?? "language-";
          const name = Array.from(codeElement(element).classList).find((item) => item.startsWith(prefix));
          return name?.slice(prefix.length) || null;
        },
        rendered: false,
      },
      // Long lines either wrap or stay numbered; a wrapped line would lose its number.
      wrap: flag("data-wrap", "wrap"),
      lineNumbers: flag("data-line-numbers", "lineNumbers"),
      caption: {
        default: "",
        parseHTML: (element: HTMLElement) => element.querySelector(".featul-code-caption")?.textContent ?? "",
        renderHTML: () => ({}),
      },
    };
  },

  parseHTML() {
    return [
      { tag: "div.featul-code", preserveWhitespace: "full", contentElement: codeElement },
      { tag: "pre", preserveWhitespace: "full", contentElement: codeElement },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return codeBlockSpec(node, this.options, HTMLAttributes, [0]);
  },

  // Read-only editors (changelog, help, widget) get a plain view with a copy button, which keeps
  // the button's copied state out of ProseMirror's DOM observer.
  addNodeView() {
    if (this.editor.options.editable) return ReactNodeViewRenderer(CodeBlockView);
    const options = this.options;

    return ({ node, HTMLAttributes }) => {
      const { dom, contentDOM } = DOMSerializer.renderSpec(
        document,
        codeBlockSpec(node, options, HTMLAttributes, [0], true),
      );
      const button = (dom as HTMLElement).querySelector<HTMLButtonElement>(".featul-code-copy");
      let reset: ReturnType<typeof setTimeout> | undefined;

      button?.addEventListener("click", () => {
        navigator.clipboard
          ?.writeText(contentDOM?.textContent ?? "")
          .then(() => {
            button.dataset.copied = "true";
            button.textContent = "Copied";
            button.setAttribute("aria-label", "Copied");
            clearTimeout(reset);
            reset = setTimeout(() => {
              delete button.dataset.copied;
              button.textContent = "Copy";
              button.setAttribute("aria-label", "Copy code");
            }, COPIED_MS);
          })
          .catch(() => {});
      });

      return {
        dom,
        contentDOM,
        stopEvent: (event) => !!button && button.contains(event.target as Node),
        ignoreMutation: (mutation) =>
          mutation.type !== "selection" && !contentDOM?.contains(mutation.target),
        destroy: () => clearTimeout(reset),
      };
    };
  },
}).configure({
  lowlight,
  enableTabIndentation: true,
  tabSize: 2,
  HTMLAttributes: { spellcheck: "false" },
});

type HighlightNode = {
  type: string;
  value?: string;
  properties?: { className?: string[] };
  children?: HighlightNode[];
};

/** Same flattening as the lowlight plugin: one span per text run carrying every enclosing class. */
function highlightSpecs(nodes: HighlightNode[], classes: string[] = []): DOMOutputSpec[] {
  return nodes.flatMap<DOMOutputSpec>((node) => {
    const nested = [...classes, ...(node.properties?.className ?? [])];
    if (node.children) return highlightSpecs(node.children, nested);
    const text = node.value ?? "";
    return nested.length ? [["span", { class: nested.join(" ") }, text]] : [text];
  });
}

/**
 * For static renders (EditorStaticContent): bakes the lowlight highlighting into the HTML,
 * since the plugin that decorates the live editor never runs there.
 */
export const StaticCodeBlock = CodeBlock.extend({
  renderHTML({ node, HTMLAttributes }) {
    const text = node.textContent;
    const language: string | null = node.attrs.language || this.options.defaultLanguage;
    const tree =
      language && lowlight.registered(language)
        ? lowlight.highlight(language, text)
        : lowlight.highlightAuto(text);

    return codeBlockSpec(node, this.options, HTMLAttributes, highlightSpecs(tree.children as HighlightNode[]), true);
  },
});
