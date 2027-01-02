import { mergeAttributes } from "@tiptap/core";
import { Blockquote } from "@tiptap/extension-blockquote";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { colorAttribute } from "../../lib/colors";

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

/**
 * Callouts are blockquotes, so every quote already written, `>` in markdown, and everything that
 * reads the stored content keep working. `variant: "quote"` is the plain quote with a bar.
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
		};
	},

	renderHTML({ HTMLAttributes }) {
		return ["blockquote", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
	},

	addProseMirrorPlugins() {
		const { editor, name } = this;
		return [
			new Plugin({
				key: new PluginKey("calloutIcon"),
				props: {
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
										button.setAttribute("aria-label", "Change icon");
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
