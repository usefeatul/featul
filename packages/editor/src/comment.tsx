import { Extension, type Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import { generateHTML } from "@tiptap/html";
import { MarkdownManager, Markdown } from "@tiptap/markdown";
import { type JSONContent, type UseEditorOptions, useEditor } from "@tiptap/react";
import { useRef } from "react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { configureMention } from "./extensions/mention/mention";
import type { MentionSuggestionSource } from "./types";
import "./styles/editor.css";
import "./styles/comment.css";
import "./styles/description.css";

/**
 * Comments use a small slice of the editor: paragraphs, lists, quotes, code and links,
 * plus @mentions. They're stored as markdown so notifications, email and the MCP server
 * can read them as text.
 */
const commentStarterKit = StarterKit.configure({
	heading: false,
	horizontalRule: false,
	code: { HTMLAttributes: { spellcheck: "false" } },
	codeBlock: { HTMLAttributes: { spellcheck: "false" } },
	link: {
		autolink: true,
		defaultProtocol: "https",
		protocols: ["http", "https"],
		HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
		openOnClick: false,
	},
});

/** Mentions are written back as plain `@Name` so the server can resolve them. */
const commentMention = (suggestions?: MentionSuggestionSource) =>
	configureMention({ suggestions, className: "mention" }).extend({
		renderMarkdown: (node: JSONContent) =>
			`@${String(node.attrs?.label ?? node.attrs?.id ?? "")}`,
	});

export type CommentKitOptions = {
	placeholder?: string;
	mentionSuggestions?: MentionSuggestionSource;
};

export const CommentKit = ({ placeholder, mentionSuggestions }: CommentKitOptions = {}) => [
	Markdown,
	commentStarterKit,
	Placeholder.configure({ placeholder: placeholder ?? "" }),
	commentMention(mentionSuggestions),
];

let staticKit: ReturnType<typeof CommentKit> | undefined;
let manager: MarkdownManager | undefined;

function getStaticKit() {
	staticKit ??= CommentKit();
	return staticKit;
}

function getManager() {
	manager ??= new MarkdownManager({ extensions: getStaticKit() });
	return manager;
}

/** Parse a markdown comment into editor JSON. */
export function parseCommentMarkdown(markdown: string): JSONContent {
	try {
		return getManager().parse(markdown);
	} catch {
		return {
			type: "doc",
			content: [{ type: "paragraph", content: markdown ? [{ type: "text", text: markdown }] : [] }],
		};
	}
}

/** Render comment JSON to HTML. Only nodes in the comment schema survive, so it's safe to inject. */
export function renderCommentHtml(content: JSONContent): string {
	try {
		return generateHTML(content, getStaticKit());
	} catch {
		return "";
	}
}

export type CommentSlashState = {
	query: string;
	range: Range;
	/** Caret rect of the "/" query, for placing the menu. */
	rect: DOMRect | null;
};

/** The app renders the "/" menu; the editor only reports the query and forwards keys. */
export type CommentSlashBridge = {
	onChange: (state: CommentSlashState | null) => void;
	onKeyDown: (event: KeyboardEvent) => boolean;
	/** True while the menu is showing at least one command. */
	isOpen: () => boolean;
};

type CommentKeys = {
	onSubmit?: () => void;
	onCancel?: () => void;
	slash?: CommentSlashBridge;
};

const slashPluginKey = new PluginKey("commentSlash");

/** "/" anywhere after a space opens the comment command menu (not inside code). */
const commentSlash = (keys: { current: CommentKeys }) =>
	Extension.create({
		name: "commentSlash",
		addProseMirrorPlugins() {
			return [
				Suggestion({
					editor: this.editor,
					char: "/",
					pluginKey: slashPluginKey,
					decorationClass: "slash-query",
					allow: ({ state }) =>
						!state.selection.$from.parent.type.spec.code &&
						!state.selection.$from.marks().some((mark) => mark.type.spec.code),
					items: () => [],
					command: () => {},
					render: () => {
						const report = (props: { query: string; range: Range; clientRect?: (() => DOMRect | null) | null }) =>
							keys.current.slash?.onChange({
								query: props.query,
								range: props.range,
								rect: props.clientRect?.() ?? null,
							});
						return {
							onStart: report,
							onUpdate: report,
							onExit: () => keys.current.slash?.onChange(null),
							onKeyDown: ({ event }) => keys.current.slash?.onKeyDown(event) ?? false,
						};
					},
				}),
			];
		},
	});

/**
 * Enter sends, Shift+Enter starts a new paragraph. Lists, code blocks and an open @mention menu
 * keep Enter for themselves. Runs before the default keymap (priority 1000).
 */
const commentKeys = (keys: { current: CommentKeys }) =>
	Extension.create({
		name: "commentKeys",
		priority: 1000,
		addKeyboardShortcuts() {
			return {
				Enter: ({ editor }) => {
					const submit = keys.current.onSubmit;
					if (!submit || keys.current.slash?.isOpen()) return false;
					if (editor.isActive("listItem") || editor.isActive("codeBlock")) return false;
					if (editor.view.dom.querySelector(".suggestion")) return false;
					// "```" + Enter opens a code block instead of sending.
					if (/^```[\w-]*$/.test(editor.state.selection.$from.parent.textContent)) return false;
					submit();
					return true;
				},
				// A new paragraph, not a line break, so "/" blocks and ``` work on the next line.
				"Shift-Enter": ({ editor }) => {
					if (!keys.current.onSubmit) return false;
					if (editor.isActive("listItem") || editor.isActive("codeBlock")) return false;
					return editor.commands.splitBlock();
				},
				"Mod-Enter": () => {
					const submit = keys.current.onSubmit;
					if (!submit || keys.current.slash?.isOpen()) return false;
					submit();
					return true;
				},
				Escape: ({ editor }) => {
					const cancel = keys.current.onCancel;
					if (!cancel || keys.current.slash?.isOpen()) return false;
					if (editor.view.dom.querySelector(".suggestion")) return false;
					cancel();
					return true;
				},
			};
		},
	});

export type UseCommentEditorOptions = Omit<UseEditorOptions, "extensions"> &
	CommentKitOptions &
	CommentKeys;

/** A comment box editor. Read the comment with `editor.getMarkdown()`. */
export function useCommentEditor({
	placeholder,
	mentionSuggestions,
	onSubmit,
	onCancel,
	slash,
	...options
}: UseCommentEditorOptions) {
	const keys = useRef<CommentKeys>({});
	keys.current = { onSubmit, onCancel, slash };
	return useEditor({
		immediatelyRender: false,
		...options,
		extensions: [
			...CommentKit({ placeholder, mentionSuggestions }),
			commentKeys(keys),
			commentSlash(keys),
		],
	});
}

/**
 * Request descriptions use the comment kit plus headings and dividers, without mentions.
 * Stored as markdown, like comments.
 */
const descriptionStarterKit = StarterKit.configure({
	heading: { levels: [2, 3] },
	code: { HTMLAttributes: { spellcheck: "false" } },
	codeBlock: { HTMLAttributes: { spellcheck: "false" } },
	link: {
		autolink: true,
		defaultProtocol: "https",
		protocols: ["http", "https"],
		HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
		openOnClick: false,
	},
});

export type DescriptionKitOptions = {
	/** Shown when the description is empty. */
	placeholder?: string;
	/** Shown on the empty line holding the caret. */
	linePlaceholder?: string;
};

export const DescriptionKit = ({ placeholder = "", linePlaceholder = "" }: DescriptionKitOptions = {}) => [
	Markdown,
	descriptionStarterKit,
	Placeholder.configure({
		placeholder: ({ editor, node }) => {
			if (node.type.name === "heading") return "Heading";
			return editor.isEmpty ? placeholder : linePlaceholder;
		},
	}),
];

let descriptionKit: ReturnType<typeof DescriptionKit> | undefined;
let descriptionManager: MarkdownManager | undefined;

function getDescriptionKit() {
	descriptionKit ??= DescriptionKit();
	return descriptionKit;
}

/** Parse a markdown description into editor JSON. */
export function parseDescriptionMarkdown(markdown: string): JSONContent {
	try {
		descriptionManager ??= new MarkdownManager({ extensions: getDescriptionKit() });
		return descriptionManager.parse(markdown);
	} catch {
		return {
			type: "doc",
			content: [{ type: "paragraph", content: markdown ? [{ type: "text", text: markdown }] : [] }],
		};
	}
}

/** Render description JSON to HTML. Only nodes in the description schema survive. */
export function renderDescriptionHtml(content: JSONContent): string {
	try {
		return generateHTML(content, getDescriptionKit());
	} catch {
		return "";
	}
}

export type UseDescriptionEditorOptions = Omit<UseEditorOptions, "extensions"> &
	DescriptionKitOptions & {
	slash?: CommentSlashBridge;
	/** Escape: leave the editor. */
	onDone?: () => void;
};

/** The always-editable request description. Read it with `editor.getMarkdown()`. */
export function useDescriptionEditor({
	placeholder,
	linePlaceholder,
	slash,
	onDone,
	...options
}: UseDescriptionEditorOptions) {
	const keys = useRef<CommentKeys>({});
	keys.current = { onCancel: onDone, slash };
	return useEditor({
		immediatelyRender: false,
		...options,
		extensions: [...DescriptionKit({ placeholder, linePlaceholder }), commentKeys(keys), commentSlash(keys)],
	});
}
