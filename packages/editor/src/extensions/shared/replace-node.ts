import type { NodeViewProps } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

/** Swap the placeholder this view draws for real content, or remove it when there is none. */
export function replaceNode(
	{ editor, getPos }: Pick<NodeViewProps, "editor" | "getPos">,
	content?: { type: string; attrs: Record<string, unknown> },
) {
	const pos = getPos();
	if (typeof pos !== "number") return;

	editor
		.chain()
		.focus()
		.command(({ tr, state }) => {
			const node = tr.doc.nodeAt(pos);
			if (!node) return false;
			const paragraph = state.schema.nodes.paragraph!;
			// Removing leaves an empty line in its place, where the slash command was typed.
			const next = content ? state.schema.node(content.type, content.attrs) : paragraph.create();
			tr.replaceWith(pos, pos + node.nodeSize, next);

			// The caret goes on the line below, so typing carries on instead of replacing the block.
			let line = pos;
			if (content) {
				line += next.nodeSize;
				if (!tr.doc.nodeAt(line)?.isTextblock) tr.insert(line, paragraph.create());
			}
			tr.setSelection(TextSelection.create(tr.doc, line + 1));
			return true;
		})
		.run();
}
