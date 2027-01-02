import type { CommandProps } from "@tiptap/core";
import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { asAlign, asWidth, mediaStyle } from "../shared/media";
import { FigureView } from "./figure-view";
import { getSafeHttpUrlFromString, getSafeImageSrc } from "../../lib/safe-url";

declare module "@tiptap/core" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: Extending tiptap commands
  interface Commands<ReturnType> {
    figure: {
      setFigure: (options: {
        src: string;
        alt?: string;
        caption?: string;
        href?: string;
        width?: string;
        height?: string;
        widthUnit?: "percent" | "pixel";
        align?: "left" | "center" | "right";
      }) => ReturnType;
      updateFigure: (attrs: {
        alt?: string;
        caption?: string;
        href?: string;
        width?: string;
        height?: string;
        widthUnit?: "percent" | "pixel";
        align?: "left" | "center" | "right";
      }) => ReturnType;
    };
  }
}

export const Figure = Node.create({
  name: "figure",
  group: "block",
  content: "",
  draggable: true,
  selectable: true,
  isolating: true,

  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) =>
          getSafeImageSrc(
            element.querySelector("img")?.getAttribute("src") ||
              element.querySelector("a img")?.getAttribute("src"),
          ),
        renderHTML: (attributes) => {
          // Return attribute to make it available in HTMLAttributes
          // Main renderHTML will apply it to img element
          return { src: getSafeImageSrc(attributes.src) };
        },
      },
      alt: {
        default: "",
        parseHTML: (element) =>
          element.querySelector("img")?.getAttribute("alt") ||
          element.querySelector("a img")?.getAttribute("alt") ||
          "",
        renderHTML: (attributes) => {
          // Return attribute to make it available in HTMLAttributes
          // Main renderHTML will apply it to img element
          return { alt: attributes.alt };
        },
      },
      caption: {
        default: "",
        parseHTML: (element) =>
          element.querySelector("figcaption")?.textContent || "",
        renderHTML: (attributes) => {
          // Return attribute to make it available in HTMLAttributes
          // Main renderHTML will use it for figcaption content
          return { caption: attributes.caption };
        },
      },
      href: {
        default: null,
        parseHTML: (element) =>
          getSafeHttpUrlFromString(
            element.querySelector("a")?.getAttribute("href") || "",
          ),
        renderHTML: (attributes) => {
          const href = getSafeHttpUrlFromString(String(attributes.href || ""));
          return href ? { href } : {};
        },
      },
      width: {
        default: "100",
        parseHTML: (element) => element.getAttribute("data-width") || "100",
        renderHTML: (attributes) => ({
          "data-width": attributes.width,
        }),
      },
      height: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-height") || null,
        renderHTML: (attributes) => ({
          "data-height": attributes.height,
        }),
      },
      widthUnit: {
        default: "percent",
        parseHTML: (element) =>
          element.getAttribute("data-width-unit") || "percent",
        renderHTML: (attributes) => ({
          "data-width-unit": attributes.widthUnit,
        }),
      },
      align: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") || "center",
        renderHTML: (attributes) => ({
          "data-align": attributes.align,
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure",
        getAttrs: (element) => {
          if (typeof element === "string") {
            return false;
          }
          const img = element.querySelector("img");
          return img ? {} : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { src, alt, href, caption, ...attrs } = HTMLAttributes;
    const figureAttrs = {
      ...attrs,
      style: mediaStyle(asWidth(attrs["data-width"]), asAlign(attrs["data-align"])),
    };

    // Prepare img attributes
    const imgAttrs: Record<string, string> = {};
    const safeSrc = getSafeImageSrc(src);
    if (safeSrc) {
      imgAttrs.src = safeSrc;
    }
    if (alt) {
      imgAttrs.alt = alt;
    }

    // Prepare figcaption content
    const figcaptionContent = caption || "";

    const safeHref = getSafeHttpUrlFromString(String(href || ""));

    // If href exists, wrap img in anchor tag
    if (safeHref) {
      return [
        "figure",
        mergeAttributes(figureAttrs),
        ["a", { href: safeHref }, ["img", imgAttrs]],
        ["figcaption", {}, figcaptionContent],
      ];
    }

    // Otherwise, render img directly
    return [
      "figure",
      mergeAttributes(figureAttrs),
      ["img", imgAttrs],
      ["figcaption", {}, figcaptionContent],
    ];
  },

  addCommands() {
    return {
      setFigure:
        (options) =>
        ({ commands }: CommandProps) =>
          getSafeImageSrc(options.src)
            ? commands.insertContent({
                type: this.name,
                attrs: { ...options, src: getSafeImageSrc(options.src) },
              })
            : false,
      updateFigure:
        (attrs) =>
        ({ commands, tr, state }: CommandProps) => {
          const { selection } = state;
          const node = tr.doc.nodeAt(selection.from);

          if (node?.type.name === this.name) {
            return commands.updateAttributes(this.name, attrs);
          }

          return false;
        },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureView);
  },
});
