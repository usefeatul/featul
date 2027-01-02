import type { DOMOutputSpec } from "@tiptap/pm/model";

/** Sent when the line under a quote is clicked; components/blocks/quote-person-menu.tsx opens its fields. */
export const QUOTE_PERSON_EVENT = "featul:quote-person";

/** Longer than any real name or title; stored content can hold anything. */
const MAX = 120;

export const asPersonText = (value: unknown) => (typeof value === "string" ? value.slice(0, MAX) : "");

/** First letters of the first and last word. */
export function initialsOf(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	const letters = [words[0], words.length > 1 ? words.at(-1) : undefined].map((word) => (word ? [...word][0] : ""));
	return letters.join("").toUpperCase();
}

/** The person under a quote. Without one, readers get nothing and the editor an empty line to click. */
export function quotePerson(attrs: Record<string, unknown>, editable: boolean): DOMOutputSpec | null {
	const name = asPersonText(attrs.author).trim();
	const role = asPersonText(attrs.role).trim();
	const line = { class: "quote-person", contenteditable: "false" };
	if (!name && !role) return editable ? ["footer", { ...line, "data-empty": "" }] : null;

	const parts: DOMOutputSpec[] = [];
	if (name) {
		parts.push(["span", { class: "quote-face", "aria-hidden": "true" }, initialsOf(name)]);
		parts.push(["span", { class: "quote-name" }, name]);
	}
	if (role) parts.push(["span", { class: "quote-role" }, role]);
	return ["footer", line, ...parts] as unknown as DOMOutputSpec;
}
