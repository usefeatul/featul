import { cn } from "@featul/ui/lib/utils";
import { Color } from "@tiptap/extension-color";
import { FileHandler } from "@tiptap/extension-file-handler";
import { Highlight } from "@tiptap/extension-highlight";
import { Image } from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { NodeRange } from "@tiptap/extension-node-range";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Typography from "@tiptap/extension-typography";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { BlockKeys } from "./block-keys";
import { Callout } from "./callout/callout";
import { CodeBlock } from "./code-block/code-block";
import { Figure } from "./figure/figure";
import { getSafeImageSrc } from "../lib/safe-url";
import { ImageUpload } from "./image-upload/image-upload";
import { MarkdownInput } from "./markdown-input/markdown-input";
import { configureMention } from "./mention/mention";
import { configureSlashCommand } from "./slash-command/slash-command";
import { Table } from "./table/table";
import { TableCell } from "./table/table-cell";
import { TableHeader } from "./table/table-header";
import { TableRow } from "./table/table-row";
import { Twitter } from "./twitter/twitter";
import { TwitterUpload } from "./twitter/twitter-upload";
import { Youtube } from "./youtube/youtube";
import { YouTubeUpload } from "./youtube/youtube-upload";
import "../styles/task-list.css";
import "../styles/editor.css";
import "../styles/content.css";

import type { ImageUploadOptions, MentionSuggestionSource } from "../types";

/**
 * Extension kit configuration options
 */
export type ExtensionKitOptions = {
  /** Character limit for the editor */
  limit?: number;
  /** Placeholder text for empty editor */
  placeholder?: string;
  /** Image upload configuration */
  imageUpload?: ImageUploadOptions;
  /** Mention suggestions shown after typing '@' */
  mentionSuggestions?: MentionSuggestionSource;
  /** Extra slash command items merged before defaults */
  additionalSlashSuggestions?: import("../types").AdditionalSlashSuggestionsSource;
};

/**
 * Extension Kit
 * Bundles all editor extensions with default configurations
 */
export const ExtensionKit = ({
  limit,
  placeholder,
  imageUpload,
  mentionSuggestions,
  additionalSlashSuggestions,
}: ExtensionKitOptions = {}) => {
  return [
    // Markdown extension for parsing and serializing markdown
    Markdown,

    // StarterKit with customizations. Node styling lives in styles/content.css, so these configs carry behaviour only, not utility classes.
    StarterKit.configure({
      blockquote: false, // Callout is the blockquote here
      codeBlock: false, // Using custom CodeBlock with syntax highlighting
      heading: {
        levels: [1, 2, 3],
      },
      code: {
        HTMLAttributes: {
          spellcheck: "false",
        },
      },
      link: {
        autolink: true,
        defaultProtocol: "https",
        protocols: ["http", "https"],
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
        openOnClick: false,
      },
      dropcursor: {
        color: "#2383E2",
        width: 3,
      },
    }),

    // Typography for smart quotes, dashes, etc.
    Typography,

    // Hint on the empty line holding the caret
    Placeholder.configure({
      includeChildren: true,
      showOnlyCurrent: true,
      placeholder: ({ editor, node, pos }) => {
        if (node.type.name === "heading") return `Heading ${node.attrs.level}`;
        if (node.type.name !== "paragraph") return "";
        const parent = editor.state.doc.resolve(Math.min(pos, editor.state.doc.content.size)).parent.type.name;
        if (parent === "taskItem") return "To-do";
        if (parent === "listItem") return "List";
        if (parent !== "doc") return "";
        return placeholder ?? "Press / for commands";
      },
    }),

    // Character count
    CharacterCount.configure({
      limit,
    }),

    // Code block with syntax highlighting
    CodeBlock,

    // Subscript and superscript
    Superscript,
    Subscript,

    // Mention support for @-references
    configureMention({
      suggestions: mentionSuggestions,
      className: cn("mention"),
    }),

    // Text alignment for paragraphs and headings
    TextAlign.configure({
      types: ["heading", "paragraph"],
    }),

    // Slash command
    configureSlashCommand(additionalSlashSuggestions),

    // Enables selecting a range of blocks
    NodeRange,

    // Callouts and quotes
    Callout,

    // Duplicate, tick and outdent from the keyboard
    BlockKeys,

    // Table extensions
    Table,
    TableRow,
    TableCell,
    TableHeader,

    // YouTube
    Youtube.configure({
      controls: true,
      nocookie: false,
    }),

    // YouTube Upload (placeholder node for YouTube upload component)
    YouTubeUpload,

    // Twitter
    Twitter.configure({
      addPasteHandler: true,
      inline: false,
    }),

    // Twitter Upload (placeholder node for Twitter upload component)
    TwitterUpload,

    // Image extension for backward compatibility with older posts
    // Only HTTPS sources render; data: and other schemes are dropped.
    Image.extend({
      addAttributes() {
        return {
          ...this.parent?.(),
          src: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getSafeImageSrc(element.getAttribute("src")),
            renderHTML: (attributes: Record<string, unknown>) => {
              const src = getSafeImageSrc(attributes.src);
              return src ? { src } : {};
            },
          },
        };
      },
    }).configure({
      inline: false,
      allowBase64: false,
    }),

    // Figure (image with caption support)
    Figure,

    // Image Upload (placeholder node for image upload component)
    ImageUpload.configure(imageUpload ?? {}),

    // File Handler for drag-and-drop and paste image uploads
    FileHandler.configure({
      allowedMimeTypes: ["image/png", "image/jpeg", "image/gif", "image/webp"],
      onDrop: (currentEditor, files, _pos) => {
        for (const file of files) {
          // Insert imageUpload node at drop position with the file
          currentEditor.chain().focus().setImageUpload({ file }).run();
        }
      },
      onPaste: (currentEditor, files) => {
        for (const file of files) {
          // Insert imageUpload node at cursor with the file
          currentEditor.chain().focus().setImageUpload({ file }).run();
        }
      },
    }),

    // Task list
    TaskList,
    TaskItem.configure({
      nested: true,
    }),

    // Text styling kit (Tiptap v3)
    TextStyleKit,

    // Color extension for text color
    Color,

    // Highlight extension for text highlighting
    Highlight.configure({ multicolor: true }),

    // Markdown input handling (paste and file drop)
    MarkdownInput,
  ];
};

export default ExtensionKit;
