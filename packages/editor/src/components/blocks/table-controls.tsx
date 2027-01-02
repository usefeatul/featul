import { DropdownMenuTrigger } from "@featul/ui/components/dropdown-menu";
import { cn } from "@featul/ui/lib/utils";
import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import {
	addColumn,
	addRow,
	CellSelection,
	deleteCellSelection,
	moveTableColumn,
	moveTableRow,
	TableMap,
} from "@tiptap/pm/tables";
import { useCurrentEditor } from "@tiptap/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { asBlockColor } from "../../lib/colors";
import { EditorTip, TipLines } from "../ui/editor-tip";
import {
	ArrowDownIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	ArrowUpIcon,
	ClearIcon,
	ColorIcon,
	CopyIcon,
	GripIcon,
	PlusIcon,
	TrashIcon,
} from "../ui/glyphs";
import { ColorMenuItems, Menu, MenuContent, MenuItem, MenuSeparator, MenuSub } from "../ui/menu";

type Axis = "row" | "column";
type Box = { left: number; top: number; width: number; height: number };
type Spot = {
	table: HTMLTableElement;
	/** Position of the table node. */
	pos: number;
	row: number;
	column: number;
	/** Visible part of the table, and the hovered cell's row and column, all inside the container. */
	area: Box;
	rowBox: Box;
	columnBox: Box;
};

const BAR = 16;
/** How far outside the table the pointer can go before the handles leave. */
const REACH = { left: 12, top: 14, right: BAR + 10, bottom: BAR + 10 };
const DRAG_AFTER = 4;

const barClass =
	"absolute flex cursor-pointer items-center justify-center rounded-[3px] border-0 bg-[#37352F]/[0.05] p-0 text-[#787774] outline-none hover:bg-[#37352F]/[0.1] focus-visible:bg-[#37352F]/[0.1] dark:bg-white/[0.045] dark:text-[#9B9B9B] dark:hover:bg-white/[0.09] dark:focus-visible:bg-white/[0.09]";

const isHeader = (node: ProseMirrorNode | null) => node?.type.spec.tableRole === "header_cell";

/** Header rows and columns stay first: nothing is added or dropped before them. */
function headers(table: ProseMirrorNode, map: TableMap) {
	const all = (cells: number[]) => cells.every((cell) => isHeader(table.nodeAt(cell)));
	const box = { left: 0, top: 0, right: map.width, bottom: map.height };
	const row = all(map.cellsInRect({ ...box, bottom: 1 }));
	// A header row already covers the first cell of every column.
	const below = map.height > 1 ? map.cellsInRect({ ...box, top: 1, right: 1 }) : [];
	return { row: row ? 1 : 0, column: below.length > 0 && all(below) ? 1 : 0 };
}

function spotAt(editor: Editor, container: HTMLElement, x: number, y: number): Spot | null {
	const wrapper = Array.from(editor.view.dom.querySelectorAll<HTMLElement>(".tableWrapper")).find((element) => {
		const rect = element.getBoundingClientRect();
		return (
			x >= rect.left - REACH.left &&
			x <= rect.right + REACH.right &&
			y >= rect.top - REACH.top &&
			y <= rect.bottom + REACH.bottom
		);
	});
	const table = wrapper?.querySelector("table");
	if (!wrapper || !table) return null;

	const frame = wrapper.getBoundingClientRect();
	const grid = table.getBoundingClientRect();
	const right = Math.min(frame.right, grid.right);
	const px = Math.min(Math.max(x, Math.max(frame.left, grid.left) + 1), right - 1);
	const py = Math.min(Math.max(y, grid.top + 1), grid.bottom - 1);
	const cell = Array.from(table.querySelectorAll<HTMLTableCellElement>("td, th")).find((element) => {
		const rect = element.getBoundingClientRect();
		return px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;
	});
	if (!cell) return null;

	const $inside = editor.state.doc.resolve(editor.view.posAtDOM(cell, 0));
	let depth = $inside.depth;
	while (depth > 0 && $inside.node(depth).type.spec.tableRole !== "table") depth -= 1;
	if (depth === 0) return null;
	const start = $inside.start(depth);
	const at = TableMap.get($inside.node(depth)).findCell($inside.before(depth + 2) - start);

	const origin = container.getBoundingClientRect();
	const rect = cell.getBoundingClientRect();
	const area = {
		left: frame.left - origin.left,
		top: grid.top - origin.top,
		width: right - frame.left,
		height: grid.height,
	};
	return {
		table,
		pos: start - 1,
		row: at.top,
		column: at.left,
		area,
		rowBox: { ...area, top: rect.top - origin.top, height: rect.height },
		columnBox: { ...area, left: rect.left - origin.left, width: rect.width },
	};
}

/** Notion's table handles: a grip per row and column with a menu and drag, and + bars to grow it. */
export function EditorTableControls() {
	const { editor } = useCurrentEditor();
	const [container, setContainer] = useState<HTMLElement | null>(null);

	useEffect(() => {
		const parent = editor?.view.dom.parentElement ?? null;
		if (parent && getComputedStyle(parent).position === "static") parent.style.position = "relative";
		setContainer(parent);
	}, [editor]);

	if (!editor || !container) return null;
	return createPortal(<Controls container={container} editor={editor} />, container);
}

function Controls({ editor, container }: { editor: Editor; container: HTMLElement }) {
	const [spot, setSpot] = useState<Spot | null>(null);
	const [open, setOpen] = useState<Axis | null>(null);
	const [drop, setDrop] = useState<Box | null>(null);
	const root = useRef<HTMLDivElement>(null);
	// Read by the listeners below, which outlive a render.
	const held = useRef(false);
	held.current = open !== null;
	const dragged = useRef(false);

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
				if (root.current?.contains(target)) return;
				// A menu or dialog over the page is not the page.
				const onPage = !!target && (container.contains(target) || target.contains(container));
				setSpot(onPage ? spotAt(editor, container, event.clientX, event.clientY) : null);
			});
		};
		const onUpdate = ({ transaction }: { transaction: { docChanged: boolean } }) => {
			if (transaction.docChanged) hide();
		};
		const dom = editor.view.dom;
		document.addEventListener("mousemove", onMove);
		dom.addEventListener("keydown", hide);
		// Wide tables scroll sideways under the handles.
		dom.addEventListener("scroll", hide, true);
		editor.on("transaction", onUpdate);
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("mousemove", onMove);
			dom.removeEventListener("keydown", hide);
			dom.removeEventListener("scroll", hide, true);
			editor.off("transaction", onUpdate);
		};
	}, [editor, container]);

	const table = spot ? editor.state.doc.nodeAt(spot.pos) : null;
	if (!spot || table?.type.spec.tableRole !== "table") return null;

	const map = TableMap.get(table);
	const first = headers(table, map);
	const indexOf = (axis: Axis) => (axis === "row" ? spot.row : spot.column);

	const select = (axis: Axis) => {
		const index = indexOf(axis);
		const [from, to] =
			axis === "row"
				? [map.positionAt(index, 0, table), map.positionAt(index, map.width - 1, table)]
				: [map.positionAt(0, index, table), map.positionAt(map.height - 1, index, table)];
		const { state, view } = editor;
		const start = spot.pos + 1;
		view.dispatch(state.tr.setSelection(CellSelection.create(state.doc, start + from, start + to)));
	};

	const add = (axis: Axis, index: number) => {
		const { state, view } = editor;
		const rect = { map, table, tableStart: spot.pos + 1, left: 0, top: 0, right: map.width, bottom: map.height };
		view.dispatch((axis === "row" ? addRow : addColumn)(state.tr, rect, index));
		setSpot(null);
	};

	const duplicate = (axis: Axis) => {
		const { state, view } = editor;
		const { tr } = state;
		const start = spot.pos + 1;
		if (axis === "row") {
			let after = start;
			for (let index = 0; index <= spot.row; index += 1) after += table.child(index).nodeSize;
			tr.insert(after, table.child(spot.row).copy(table.child(spot.row).content));
		} else {
			// Last row first, so the earlier positions stay right.
			for (let row = map.height - 1; row >= 0; row -= 1) {
				const at = map.map[row * map.width + spot.column]!;
				const cell = table.nodeAt(at)!;
				tr.insert(start + at + cell.nodeSize, cell.copy(cell.content));
			}
		}
		view.dispatch(tr);
	};

	const remove = (axis: Axis) => {
		const chain = editor.chain().focus();
		if ((axis === "row" ? map.height : map.width) === 1) chain.deleteTable().run();
		else if (axis === "row") chain.deleteRow().run();
		else chain.deleteColumn().run();
	};

	const grip = (axis: Axis) => {
		const index = indexOf(axis);
		const isRow = axis === "row";
		const fixed = index < first[axis];
		const cells = map.cellsInRect(
			isRow
				? { left: 0, right: map.width, top: index, bottom: index + 1 }
				: { left: index, right: index + 1, top: 0, bottom: map.height },
		);
		const nodes = cells.map((cell) => table.nodeAt(cell));
		const colors = new Set(nodes.map((node) => asBlockColor(node?.attrs.color)));
		// Copying half of a merged cell would break the grid.
		const merged = nodes.some((node) => node?.attrs.colspan > 1 || node?.attrs.rowspan > 1);

		const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
			// Radix opens on press; this opens on click, so a press can become a drag.
			event.preventDefault();
			dragged.current = false;
			if (event.button !== 0 || fixed || open) return;
			const button = event.currentTarget;
			const from = { x: event.clientX, y: event.clientY };
			const origin = container.getBoundingClientRect();
			let to = index;

			const onMove = (move: globalThis.PointerEvent) => {
				if (!dragged.current) {
					if (Math.hypot(move.clientX - from.x, move.clientY - from.y) < DRAG_AFTER) return;
					dragged.current = true;
					button.setPointerCapture(move.pointerId);
					select(axis);
				}
				const over = spotAt(
					editor,
					container,
					isRow ? origin.left + spot.area.left + 1 : move.clientX,
					isRow ? move.clientY : origin.top + spot.area.top + 1,
				);
				if (!over || over.pos !== spot.pos) return;
				to = Math.max(isRow ? over.row : over.column, first[axis]);
				if (to === index || to !== (isRow ? over.row : over.column)) {
					setDrop(null);
					return;
				}
				const after = to > index;
				setDrop(
					isRow
						? { ...spot.area, top: over.rowBox.top + (after ? over.rowBox.height : 0) - 1, height: 3 }
						: { ...spot.area, left: over.columnBox.left + (after ? over.columnBox.width : 0) - 1, width: 3 },
				);
			};
			const onEnd = (end: globalThis.PointerEvent) => {
				window.removeEventListener("pointermove", onMove);
				window.removeEventListener("pointerup", onEnd);
				window.removeEventListener("pointercancel", onEnd);
				setDrop(null);
				if (!dragged.current) return;
				if (end.type === "pointerup" && to !== index) {
					const move = isRow ? moveTableRow : moveTableColumn;
					move({ from: index, to, pos: spot.pos + 1 })(editor.state, editor.view.dispatch);
				}
				setSpot(null);
			};
			window.addEventListener("pointermove", onMove);
			window.addEventListener("pointerup", onEnd);
			window.addEventListener("pointercancel", onEnd);
		};

		const middle = isRow
			? { left: spot.area.left - 9, top: spot.rowBox.top + spot.rowBox.height / 2 - 11 }
			: { left: spot.columnBox.left + spot.columnBox.width / 2 - 11, top: spot.area.top - 9 };
		// A column scrolled half out of view keeps its grip only while its middle shows.
		if (!isRow && (middle.left < spot.area.left - 11 || middle.left > spot.area.left + spot.area.width - 11)) return null;

		const name = isRow ? "row" : "column";
		return (
			<Menu
				key={axis}
				onOpenChange={(next) => {
					setOpen(next ? axis : null);
					if (!next) setSpot(null);
				}}
				open={open === axis}
			>
				<EditorTip
					label={
						<TipLines
							lines={[...(fixed ? [] : [["Drag", "to move"] as [string, string]]), ["Click", "to open menu"]]}
						/>
					}
					off={open !== null}
				>
					<DropdownMenuTrigger asChild>
						<button
							aria-label={`Move ${name} or open its menu`}
							className={cn(
								"absolute z-20 flex cursor-pointer touch-none items-center justify-center rounded-[0.25rem] border-0 bg-white p-0 text-[#787774] shadow-[0_0_0_1px_rgba(15,15,15,0.1)] outline-none hover:bg-[#F1F1EF] focus-visible:bg-[#F1F1EF] dark:bg-[#373737] dark:text-[#BDBDBD] dark:shadow-none dark:hover:bg-[#454545] dark:focus-visible:bg-[#454545]",
								isRow ? "h-[22px] w-[18px]" : "h-[18px] w-[22px]",
								!fixed && "active:cursor-grabbing",
								open === axis &&
									"bg-[#2383E2] text-white shadow-none hover:bg-[#2383E2] focus-visible:bg-[#2383E2] dark:bg-[#2383E2] dark:text-white dark:hover:bg-[#2383E2] dark:focus-visible:bg-[#2383E2]",
							)}
							onClick={() => {
								if (dragged.current) return;
								select(axis);
								setOpen(axis);
							}}
							onPointerDown={onPointerDown}
							style={middle}
							type="button"
						>
							<GripIcon className={isRow ? undefined : "rotate-90"} size={16} />
						</button>
					</DropdownMenuTrigger>
				</EditorTip>
				<MenuContent side="bottom">
					<MenuSub icon={ColorIcon} label="Color">
						<ColorMenuItems
							background={colors.size === 1 ? Array.from(colors)[0] : undefined}
							onBackground={(color) => editor.chain().focus().setCellAttribute("color", color).run()}
						/>
					</MenuSub>
					{fixed ? null : (
						<MenuItem icon={isRow ? ArrowUpIcon : ArrowLeftIcon} onSelect={() => add(axis, index)}>
							{isRow ? "Insert above" : "Insert left"}
						</MenuItem>
					)}
					<MenuItem icon={isRow ? ArrowDownIcon : ArrowRightIcon} onSelect={() => add(axis, index + 1)}>
						{isRow ? "Insert below" : "Insert right"}
					</MenuItem>
					{merged || fixed ? null : (
						<MenuItem icon={CopyIcon} onSelect={() => duplicate(axis)}>
							Duplicate
						</MenuItem>
					)}
					<MenuItem
						icon={ClearIcon}
						onSelect={() => {
							deleteCellSelection(editor.state, editor.view.dispatch);
						}}
					>
						Clear contents
					</MenuItem>
					<MenuSeparator />
					<MenuItem danger icon={TrashIcon} onSelect={() => remove(axis)}>
						Delete {name}
					</MenuItem>
				</MenuContent>
			</Menu>
		);
	};

	const { area } = spot;
	return (
		<div contentEditable={false} ref={root}>
			{grip("row")}
			{grip("column")}
			{open === null && !drop ? (
				<>
					<EditorTip label="Add a column">
						<button
							aria-label="Add a column"
							className={barClass}
							onClick={() => add("column", map.width)}
							onMouseDown={(event) => event.preventDefault()}
							style={{ left: area.left + area.width + 6, top: area.top, width: BAR, height: area.height }}
							type="button"
						>
							<PlusIcon size={12} />
						</button>
					</EditorTip>
					<EditorTip label="Add a row">
						<button
							aria-label="Add a row"
							className={barClass}
							onClick={() => add("row", map.height)}
							onMouseDown={(event) => event.preventDefault()}
							style={{ left: area.left, top: area.top + area.height + 6, width: area.width, height: BAR }}
							type="button"
						>
							<PlusIcon size={12} />
						</button>
					</EditorTip>
				</>
			) : null}
			{drop ? <div className="pointer-events-none absolute z-20 rounded-full bg-[#2383E2]" style={drop} /> : null}
		</div>
	);
}
