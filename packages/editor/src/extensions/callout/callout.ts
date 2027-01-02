import { mergeAttributes } from "@tiptap/core";
import { Blockquote } from "@tiptap/extension-blockquote";
import type { DOMOutputSpec } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { colorAttribute } from "../../lib/colors";
import { asPersonText, QUOTE_PERSON_EVENT, quotePerson } from "./quote-person";

export const CALLOUT_ICONS = [
	{ id: "info", label: "Info" },
	{ id: "tip", label: "Tip" },
	{ id: "warning", label: "Warning" },
	{ id: "success", label: "Done" },
	{ id: "error", label: "Problem" },
	{ id: "question", label: "Question" },
	{ id: "news", label: "News" },
	{ id: "pin", label: "Pin" },
	{ id: "lock", label: "Lock" },
	{ id: "star", label: "Star" },
	{ id: "fire", label: "Fire" },
	{ id: "rocket", label: "Rocket" },
] as const;

const ICON_IDS = new Set<string>(CALLOUT_ICONS.map((icon) => icon.id));
const asIcon = (value: unknown) => (typeof value === "string" && ICON_IDS.has(value) ? value : "info");

/** Sent by the icon button; components/blocks/callout-icon-menu.tsx opens the picker. */
export const CALLOUT_ICON_EVENT = "featul:callout-icon";

const personAttribute = (name: string, attribute: string) => ({
	default: "",
	parseHTML: (element: HTMLElement) => asPersonText(element.getAttribute(attribute)),
	renderHTML: (attributes: Record<string, unknown>) => {
		const text = attributes.variant === "quote" ? asPersonText(attributes[name]) : "";
		return text ? { [attribute]: text } : {};
	},
});

/**
 * Callouts are blockquotes, so every quote already written, `>` in markdown, and everything that
 * reads the stored content keep working. `variant: "quote"` is the quote, a card that can name who said it.
 */
export const Callout = Blockquote.extend({
	addAttributes() {
		return {
			variant: {
				default: null,
				parseHTML: (element: HTMLElement) => (element.getAttribute("data-variant") === "quote" ? "quote" : null),
				renderHTML: (attributes: Record<string, unknown>) =>
					attributes.variant === "quote" ? { "data-variant": "quote" } : { "data-callout": "" },
			},
			icon: {
				default: "info",
				parseHTML: (element: HTMLElement) => asIcon(element.getAttribute("data-icon")),
				renderHTML: (attributes: Record<string, unknown>) =>
					attributes.variant === "quote" ? {} : { "data-icon": asIcon(attributes.icon) },
			},
			color: colorAttribute("color", "data-color"),
			textColor: colorAttribute("textColor", "data-text-color"),
			/** Who said a quote, and their role or company. */
			author: personAttribute("author", "data-author"),
			role: personAttribute("role", "data-role"),
		};
	},

	parseHTML() {
		return [
			{
				tag: "blockquote",
				// The person's line is drawn from attributes, so it is not part of the words.
				contentElement: (element: HTMLElement) => element.querySelector<HTMLElement>(":scope > .quote-text") ?? element,
			},
		];
	},

	renderHTML({ node, HTMLAttributes }) {
		const attributes = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
		if (node.attrs.variant !== "quote") return ["blockquote", attributes, 0];
		// No editor means a static render, which is for readers.
		const person = quotePerson(node.attrs, this.editor?.isEditable ?? false);
		const text: DOMOutputSpec = ["div", { class: "quote-text" }, 0];
		return person ? ["blockquote", attributes, text, person] : ["blockquote", attributes, text];
	},

	addProseMirrorPlugins() {
		const { editor, name } = this;
		return [
			new Plugin({
				key: new PluginKey("calloutIcon"),
				props: {
					handleDOMEvents: {
						mousedown: (view, event) => {
							const line = (event.target as Element).closest?.(".quote-person");
							if (!line || !editor.isEditable) return false;
							event.preventDefault();
							const text = line.parentElement?.querySelector(":scope > .quote-text");
							if (text) {
								const pos = view.posAtDOM(text, 0) - 1;
								// Once this press is over, or it would count as one outside the popover.
								setTimeout(() =>
									view.dom.dispatchEvent(new CustomEvent(QUOTE_PERSON_EVENT, { bubbles: true, detail: { pos } })),
								);
							}
							return true;
						},
					},
					decorations: (state) => {
						if (!editor.isEditable) return DecorationSet.empty;
						const buttons: Decoration[] = [];
						state.doc.descendants((node, pos) => {
							if (node.isTextblock) return false;
							if (node.type.name !== name || node.attrs.variant === "quote") return true;
							buttons.push(
								Decoration.widget(
									pos + 1,
									(_view, getPos) => {
										const button = document.createElement("button");
										button.type = "button";
										button.className = "callout-icon-button";
										button.contentEditable = "false";
										button.tabIndex = -1;
										button.setAttribute("aria-label", "Change icon and background");
										button.addEventListener("mousedown", (event) => event.preventDefault());
										button.addEventListener("click", () => {
											const at = getPos();
											if (at === undefined) return;
											button.dispatchEvent(
												new CustomEvent(CALLOUT_ICON_EVENT, { bubbles: true, detail: { pos: at - 1 } }),
											);
										});
										return button;
									},
									{ side: -1, key: "callout-icon", ignoreSelection: true },
								),
							);
							return true;
						});
						return DecorationSet.create(state.doc, buttons);
					},
				},
			}),
		];
	},
});
