import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { useEffect, useRef, useState } from "react";

/**
 * A popover for one part of a quote or callout. It opens on `event`, which carries the block's
 * position, hangs from the part `selector` finds, and follows the block while it changes.
 */
export function useBlockPopover({
	editor,
	container,
	event,
	selector,
}: {
	editor: Editor;
	container: HTMLElement;
	event: string;
	selector: string;
}) {
	const [pos, setPos] = useState<number | null>(null);
	const [, redraw] = useState(0);
	const posRef = useRef(pos);
	posRef.current = pos;
	// A change redraws the block, so the part is looked up each time instead of kept.
	const anchor = useRef({
		getBoundingClientRect: () => {
			const block = posRef.current === null ? null : editor.view.nodeDOM(posRef.current);
			const part = block instanceof HTMLElement ? block.querySelector(selector) : null;
			return (part ?? container).getBoundingClientRect();
		},
	});

	useEffect(() => {
		const onOpen = (opened: Event) => setPos((opened as CustomEvent<{ pos: number }>).detail.pos);
		container.addEventListener(event, onOpen);
		return () => container.removeEventListener(event, onOpen);
	}, [container, event]);

	useEffect(() => {
		if (pos === null) return;
		// Undo or another edit can move the block or change what the popover shows.
		const onChange = ({ transaction }: { transaction: Transaction }) => {
			if (!transaction.docChanged) return;
			// New attributes swap the block's opening, so lean left to stay in front of it.
			setPos(transaction.mapping.map(pos, -1));
			redraw((count) => count + 1);
		};
		editor.on("transaction", onChange);
		return () => {
			editor.off("transaction", onChange);
		};
	}, [editor, pos]);

	const at = pos === null ? null : editor.state.doc.nodeAt(pos);
	const node = at?.type.name === "blockquote" ? at : null;

	const setAttrs = (attrs: Record<string, unknown>) => {
		const current = pos === null ? null : editor.state.doc.nodeAt(pos);
		if (pos === null || !current) return;
		editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, ...attrs }));
	};

	return { pos, node, anchor, setAttrs, close: () => setPos(null) };
}
