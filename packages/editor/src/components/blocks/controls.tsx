import { DropdownMenuTrigger } from "@featul/ui/components/dropdown-menu";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { useCurrentEditor } from "@tiptap/react";
import { type DragEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addBlock, wholeBlockPos } from "../../lib/blocks";
import { EditorTip, TipLines } from "../ui/editor-tip";
import { GripIcon, PlusIcon } from "../ui/glyphs";
import { Menu } from "../ui/menu";
import { BlockMenu } from "./block-menu";
import { CalloutIconMenu } from "./callout-icon-menu";
import { QuotePersonMenu } from "./quote-person-menu";

const WIDTH = 42;
const HEIGHT = 24;
/** The lane a list marker sits in, left of its item. */
const MARKER_LANE = 24;

type Spot = { pos: number; top: number; left: number };

/** ProseMirror's own record of which node an element draws. */
const posBefore = (element: Element): number | null => {
	const desc = (element as unknown as { pmViewDesc?: { node?: unknown; posBefore: number } }).pmViewDesc;
	return desc?.node ? desc.posBefore : null;
};

/** The block level with the pointer: a top-level block, or the innermost list item on that line. */
function blockElementAt(root: HTMLElement, y: number): HTMLElement | null {
	const holds = (element: Element) => {
		const rect = element.getBoundingClientRect();
		return y >= rect.top - 3 && y <= rect.bottom + 3;
	};
	const block = Array.from(root.children).find((child) => posBefore(child) !== null && holds(child));
	if (!block) return null;
	if (!block.matches("ul, ol")) return block as HTMLElement;
	const items = Array.from(block.querySelectorAll("li")).filter(holds);
	return items.at(-1) ?? (block as HTMLElement);
}

/** Middle of the block's first line, so the handle sits level with big headings and small text alike. */
function firstLineMiddle(element: HTMLElement): number {
	const line = element.matches("p, h1, h2, h3")
		? element
		: element.querySelector<HTMLElement>("[data-block-row], p, h1, h2, h3, pre, table");
	const rect = (line ?? element).getBoundingClientRect();
	if (!line || line.matches("pre, table")) return rect.top + 20;
	if (line.matches("[data-block-row]")) return rect.top + rect.height / 2;
	if (!element.contains(line) || element.querySelector("figure, iframe")) {
		return element.getBoundingClientRect().top + 20;
	}
	const lineHeight = Number.parseFloat(getComputedStyle(line).lineHeight) || HEIGHT;
	return rect.top + lineHeight / 2;
}

function spotFor(editor: Editor, element: HTMLElement, container: HTMLElement): Spot | null {
	const pos = posBefore(element);
	if (pos === null || !editor.state.doc.nodeAt(pos)) return null;
	const origin = container.getBoundingClientRect();
	// A table's row handle straddles its left edge.
	const lane = element.matches("li:not([data-checked])") ? MARKER_LANE : element.matches(".tableWrapper") ? 10 : 0;
	return {
		pos,
		top: firstLineMiddle(element) - origin.top - HEIGHT / 2,
		left: element.getBoundingClientRect().left - origin.left - WIDTH - 2 - lane,
	};
}

/** Notion's + and grip beside the hovered block, with the grip's menu, drag and drop. */
export function EditorBlockControls() {
	const { editor } = useCurrentEditor();
	const [container, setContainer] = useState<HTMLElement | null>(null);

	useEffect(() => {
		const parent = editor?.view.dom.parentElement ?? null;
		if (parent && getComputedStyle(parent).position === "static") parent.style.position = "relative";
		setContainer(parent);
	}, [editor]);

	if (!editor || !container) return null;
	return (
		<>
			{createPortal(<Controls container={container} editor={editor} />, container)}
			<CalloutIconMenu container={container} editor={editor} />
			<QuotePersonMenu container={container} editor={editor} />
		</>
	);
}

function Controls({ editor, container }: { editor: Editor; container: HTMLElement }) {
	const [spot, setSpot] = useState<Spot | null>(null);
	const [open, setOpen] = useState(false);
	const bar = useRef<HTMLDivElement>(null);
	// Read by the listeners below, which outlive a render.
	const held = useRef(false);
	held.current = open;

	useEffect(() => {
		let frame = 0;
		const hide = () => {
			if (!held.current) setSpot(null);
		};

		const onMove = (event: MouseEvent) => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				if (held.current || !editor.isEditable || editor.isDestroyed || event.buttons) return;
				const target = event.target as Node | null;
				if (bar.current?.contains(target)) return;
				const root = editor.view.dom;
				const rect = root.getBoundingClientRect();
				const near =
					event.clientX >= rect.left - WIDTH - 12 &&
					event.clientX <= rect.right &&
					event.clientY >= rect.top &&
					event.clientY <= rect.bottom;
				// The left margin belongs to the page around the editor; a menu or dialog on top does not.
				const onPage = !!target && (container.contains(target) || target.contains(container));
				const element = near && onPage ? blockElementAt(root, event.clientY) : null;
				setSpot(element ? spotFor(editor, element, container) : null);
			});
		};
		const onUpdate = ({ transaction }: { transaction: { docChanged: boolean } }) => {
			if (transaction.docChanged) hide();
		};

		document.addEventListener("mousemove", onMove);
		editor.view.dom.addEventListener("keydown", hide);
		editor.on("transaction", onUpdate);
		const root = editor.view.dom;
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("mousemove", onMove);
			root.removeEventListener("keydown", hide);
			editor.off("transaction", onUpdate);
		};
	}, [editor, container]);

	if (!spot) return null;
	const { pos } = spot;

	const select = (at: number) => {
		const { state, view } = editor;
		const selection = NodeSelection.create(state.doc, at);
		view.dispatch(state.tr.setSelection(selection));
		return selection;
	};

	const onDragStart = (event: DragEvent<HTMLButtonElement>) => {
		const { view } = editor;
		const at = wholeBlockPos(editor.state.doc, pos);
		const selection = select(at);
		const slice = selection.content();
		const { dom, text } = view.serializeForClipboard(slice);
		event.dataTransfer.clearData();
		event.dataTransfer.setData("text/html", dom.innerHTML);
		event.dataTransfer.setData("text/plain", text);
		event.dataTransfer.effectAllowed = "copyMove";
		const element = view.nodeDOM(at);
		if (element instanceof HTMLElement) event.dataTransfer.setDragImage(element, 0, 0);
		view.dragging = { slice, move: true };
	};

	return (
		<div className="featul-block-controls" contentEditable={false} ref={bar} style={{ top: spot.top, left: spot.left }}>
			<EditorTip
				label={
					<TipLines
						lines={[
							["Click", "to add below"],
							["Option-click", "to add above"],
						]}
					/>
				}
			>
				<button
					aria-label="Add a block below"
					onClick={(event) => {
						setSpot(null);
						addBlock(editor, pos, event.altKey);
					}}
					onMouseDown={(event) => event.preventDefault()}
					type="button"
				>
					<PlusIcon size={15} />
				</button>
			</EditorTip>
			<Menu
				onOpenChange={(next) => {
					setOpen(next);
					if (!next) setSpot(null);
				}}
				open={open}
			>
				<span className="relative flex">
					{/* Only an anchor: as the button, Radix would open on press and stop the browser's drag. */}
					<DropdownMenuTrigger asChild>
						<span aria-hidden="true" className="pointer-events-none absolute inset-0" tabIndex={-1} />
					</DropdownMenuTrigger>
					<EditorTip
						label={
							<TipLines
								lines={[
									["Drag", "to move"],
									["Click", "to open menu"],
								]}
							/>
						}
						off={open}
					>
						<button
							aria-expanded={open}
							aria-haspopup="menu"
							aria-label="Move or open block menu"
							data-state={open ? "open" : "closed"}
							draggable
							onClick={() => {
								select(pos);
								setOpen(true);
							}}
							onDragEnd={() => {
								editor.view.dragging = null;
								setSpot(null);
							}}
							onDragStart={onDragStart}
							type="button"
						>
							<GripIcon size={18} />
						</button>
					</EditorTip>
				</span>
				<BlockMenu editor={editor} key={pos} pos={pos} />
			</Menu>
		</div>
	);
}
