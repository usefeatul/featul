import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode, ResolvedPos } from "@tiptap/pm/model";
import { type EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { backgroundValue, type BlockColor, textColorValue } from "./colors";

const ITEMS = new Set(["listItem", "taskItem"]);
const LISTS = new Set(["bulletList", "orderedList", "taskList"]);

export const isListItem = (node: ProseMirrorNode | null | undefined) => !!node && ITEMS.has(node.type.name);

export type TurnTarget =
	| "text"
	| "heading1"
	| "heading2"
	| "heading3"
	| "bulletList"
	| "orderedList"
	| "taskList"
	| "quote"
	| "callout"
	| "code";

const TEXT_BLOCKS = new Set(["paragraph", "heading", "listItem", "taskItem", "blockquote", "codeBlock"]);

/** Pictures, videos and tables hold no text to turn into something else. */
export const canTurnInto = (node: ProseMirrorNode) => TEXT_BLOCKS.has(node.type.name);

/** The block the caret is in: the closest list item, or else the top-level node. */
export function currentBlockPos(state: EditorState): number | null {
	const { $from } = state.selection;
	for (let depth = $from.depth; depth > 0; depth -= 1) {
		if (isListItem($from.node(depth))) return $from.before(depth);
	}
	if ($from.depth > 0) return $from.before(1);
	return $from.nodeAfter ? $from.pos : null;
}

/** An only item takes its list with it, so moving or deleting it leaves no empty bullet. */
export function wholeBlockPos(doc: ProseMirrorNode, pos: number): number {
	const $pos = doc.resolve(pos);
	return LISTS.has($pos.parent.type.name) && $pos.parent.childCount === 1 ? $pos.before() : pos;
}

export function deleteBlock(editor: Editor, at: number) {
	editor
		.chain()
		.focus()
		.command(({ tr, state }) => {
			const pos = wholeBlockPos(tr.doc, at);
			const node = tr.doc.nodeAt(pos);
			if (!node) return false;
			if (tr.doc.childCount === 1 && tr.doc.resolve(pos).depth === 0) {
				tr.replaceWith(pos, pos + node.nodeSize, state.schema.nodes.paragraph!.create());
			} else {
				tr.delete(pos, pos + node.nodeSize);
			}
			return true;
		})
		.run();
}

export function duplicateBlock(editor: Editor, pos: number) {
	editor
		.chain()
		.focus()
		.command(({ tr }) => {
			const node = tr.doc.nodeAt(pos);
			if (!node) return false;
			const after = pos + node.nodeSize;
			tr.insert(after, node.copy(node.content));
			selectNear(tr, after);
			return true;
		})
		.run();
}

/** Put the caret at the end of the first line of the block at `pos`. */
function selectNear(tr: Transaction, pos: number) {
	const node = tr.doc.nodeAt(pos);
	if (!node || node.isAtom) return;
	tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1)));
}

/** Adds an empty line beside the block and opens the slash menu on it. In a list, adds an item. */
export function addBlock(editor: Editor, pos: number, above = false) {
	const node = editor.state.doc.nodeAt(pos);
	if (!node) return;
	const at = above ? pos : pos + node.nodeSize;

	if (isListItem(node)) {
		editor
			.chain()
			.focus()
			.command(({ tr, state }) => {
				tr.insert(at, node.type.create(null, state.schema.nodes.paragraph!.create()));
				selectNear(tr, at);
				return true;
			})
			.run();
		return;
	}

	const empty = node.type.name === "paragraph" && node.childCount === 0;
	editor
		.chain()
		.focus()
		.command(({ tr, state }) => {
			if (!empty) tr.insert(at, state.schema.nodes.paragraph!.create());
			tr.setSelection(TextSelection.create(tr.doc, (empty ? pos : at) + 1));
			return true;
		})
		.scrollIntoView()
		.run();
	// On its own, so the slash plugin sees a typed "/".
	editor.commands.insertContent("/");
}

export function blockTarget(node: ProseMirrorNode, $pos: ResolvedPos): TurnTarget | null {
	switch (node.type.name) {
		case "paragraph":
			return "text";
		case "heading":
			return `heading${node.attrs.level}` as TurnTarget;
		case "blockquote":
			return node.attrs.variant === "quote" ? "quote" : "callout";
		case "codeBlock":
			return "code";
		case "taskItem":
			return "taskList";
		case "listItem":
			return $pos.parent.type.name as TurnTarget;
		default:
			return null;
	}
}

/** Turn one block into another type. A list item leaves its list first, as in Notion. */
export function turnInto(editor: Editor, pos: number, target: TurnTarget) {
	const { doc } = editor.state;
	const node = doc.nodeAt(pos);
	if (!node || blockTarget(node, doc.resolve(pos)) === target) return;

	// Quote and callout are one node: switching keeps the text and everything inside it.
	if (node.type.name === "blockquote" && (target === "quote" || target === "callout")) {
		editor
			.chain()
			.focus()
			.command(({ tr }) => {
				tr.setNodeMarkup(pos, undefined, { ...node.attrs, variant: target === "quote" ? "quote" : null });
				return true;
			})
			.run();
		return;
	}

	const first = TextSelection.near(doc.resolve(pos + 1));
	const chain = editor.chain().focus().setTextSelection(first.from);

	if (isListItem(node)) {
		const $inside = doc.resolve(pos + 1);
		for (let depth = $inside.depth; depth > 0; depth -= 1) {
			const ancestor = $inside.node(depth);
			if (isListItem(ancestor)) chain.liftListItem(ancestor.type.name);
		}
	} else if (node.type.name === "blockquote") {
		chain.lift("blockquote");
	}
	if (target !== "code") chain.setNode("paragraph");

	switch (target) {
		case "heading1":
			chain.setNode("heading", { level: 1 });
			break;
		case "heading2":
			chain.setNode("heading", { level: 2 });
			break;
		case "heading3":
			chain.setNode("heading", { level: 3 });
			break;
		case "bulletList":
			chain.toggleBulletList();
			break;
		case "orderedList":
			chain.toggleOrderedList();
			break;
		case "taskList":
			chain.toggleTaskList();
			break;
		case "quote":
			chain.wrapIn("blockquote", { variant: "quote" });
			break;
		case "callout":
			chain.wrapIn("blockquote");
			break;
		case "code":
			chain.setNode("codeBlock");
			break;
	}
	chain.run();
}

export type ColorChange = { kind: "text" | "background"; color: BlockColor | null };

/** Callouts keep their colours on the block. Other blocks colour the text they hold. */
export function colorBlock(editor: Editor, pos: number, { kind, color }: ColorChange) {
	const node = editor.state.doc.nodeAt(pos);
	if (!node) return;

	if (node.type.name === "blockquote" && node.attrs.variant !== "quote") {
		editor
			.chain()
			.command(({ tr }) => {
				tr.setNodeMarkup(pos, undefined, { ...node.attrs, [kind === "text" ? "textColor" : "color"]: color });
				return true;
			})
			.run();
		return;
	}

	editor
		.chain()
		.command(({ tr, state }) => {
			const from = pos + 1;
			const to = pos + node.nodeSize - 1;
			if (kind === "text") {
				const type = state.schema.marks.textStyle!;
				tr.doc.nodesBetween(from, to, (child, childPos) => {
					if (!child.isText) return;
					const start = Math.max(childPos, from);
					const end = Math.min(childPos + child.nodeSize, to);
					const mark = child.marks.find((item) => item.type === type);
					const attrs = { ...mark?.attrs, color: color ? textColorValue(color) : null };
					tr.removeMark(start, end, type);
					if (Object.values(attrs).some(Boolean)) tr.addMark(start, end, type.create(attrs));
				});
			} else {
				const type = state.schema.marks.highlight!;
				tr.removeMark(from, to, type);
				if (color) tr.addMark(from, to, type.create({ color: backgroundValue(color) }));
			}
			return true;
		})
		.run();
}
