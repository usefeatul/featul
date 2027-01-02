import { cn } from "@featul/ui/lib/utils";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
	blockTarget,
	canTurnInto,
	colorBlock,
	deleteBlock,
	duplicateBlock,
	turnInto,
} from "../../lib/blocks";
import { BLOCK_COLORS, backgroundValue } from "../../lib/colors";
import {
	ColorIcon,
	CopyIcon,
	HeaderColumnIcon,
	HeaderRowIcon,
	TrashIcon,
	TurnIntoIcon,
} from "../ui/glyphs";
import { ColorMenuItems, MenuContent, menuFieldClass, MenuItem, menuMutedClass, MenuSeparator, MenuSub } from "../ui/menu";
import { TURN_TARGETS } from "./turn-targets";

const modKey =
	typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

/** The grip's menu. Typing filters every action, including the ones inside the submenus. */
export function BlockMenu({ editor, pos }: { editor: Editor; pos: number }) {
	const [query, setQuery] = useState("");
	const search = useRef<HTMLInputElement>(null);

	// Radix focuses the menu itself as it opens; the field takes over right after.
	useEffect(() => {
		const frame = requestAnimationFrame(() => search.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, []);

	const node = editor.state.doc.nodeAt(pos);
	if (!node) return null;

	const turnable = canTurnInto(node);
	const colorable = turnable && node.type.name !== "codeBlock";
	const isTable = node.type.name === "table";
	const callout = node.type.name === "blockquote" && node.attrs.variant !== "quote";
	const current = blockTarget(node, editor.state.doc.resolve(pos));

	const inTable = (command: "toggleHeaderRow" | "toggleHeaderColumn") => () => {
		const inside = TextSelection.near(editor.state.doc.resolve(pos + 1)).from;
		editor.chain().focus().setTextSelection(inside)[command]().run();
	};
	const duplicate = () => duplicateBlock(editor, pos);
	const remove = () => deleteBlock(editor, pos);

	const actions = [
		...(isTable
			? [
					{ label: "Header row", icon: HeaderRowIcon, run: inTable("toggleHeaderRow") },
					{ label: "Header column", icon: HeaderColumnIcon, run: inTable("toggleHeaderColumn") },
				]
			: []),
		{ label: "Duplicate", icon: CopyIcon, shortcut: `${modKey}D`, run: duplicate },
	];

	const text = query.trim().toLowerCase();
	const matches = (label: string) => label.toLowerCase().includes(text);
	const found = {
		turn: turnable ? TURN_TARGETS.filter((target) => matches(`turn into ${target.label}`)) : [],
		actions: actions.filter((action) => matches(action.label)),
		colors: colorable ? BLOCK_COLORS.filter((color) => matches(`color ${color.label} background`)) : [],
		remove: matches("Delete"),
	};
	const none = !found.turn.length && !found.actions.length && !found.colors.length && !found.remove;

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const field = search.current;
		if (!field || event.target === field || !event.currentTarget.contains(event.target as Node)) return;
		// Typing with the pointer over a row still goes to the search field.
		if (event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey) {
			event.stopPropagation();
			field.focus();
		}
	};

	const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "Escape" || event.key === "Tab") return;
		event.stopPropagation();
		const rows = event.currentTarget
			.closest('[role="menu"]')
			?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-disabled])');
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			rows?.[event.key === "ArrowDown" ? 0 : rows.length - 1]?.focus();
		} else if (event.key === "Enter" && text) {
			event.preventDefault();
			rows?.[0]?.click();
		}
	};

	const turnItem = (target: (typeof TURN_TARGETS)[number]) => (
		<MenuItem
			checked={current === target.id}
			icon={target.icon}
			key={target.id}
			onSelect={() => turnInto(editor, pos, target.id)}
		>
			{target.label}
		</MenuItem>
	);
	const actionItem = (action: (typeof actions)[number]) => (
		<MenuItem
			icon={action.icon}
			key={action.label}
			onSelect={action.run}
			shortcut={"shortcut" in action ? (action.shortcut as string) : undefined}
		>
			{action.label}
		</MenuItem>
	);

	return (
		<MenuContent onKeyDownCapture={onKeyDown} side="bottom">
			<div className="-mx-1 -mt-1">
				<input
					aria-label="Search actions"
					className={menuFieldClass}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={onFieldKeyDown}
					placeholder="Search actions…"
					ref={search}
					value={query}
				/>
			</div>
			<MenuSeparator className="mt-0" />
			{text ? (
				<>
					{found.turn.map(turnItem)}
					{found.actions.map(actionItem)}
					{found.colors.map((color) => (
						<MenuItem
							key={color.id}
							lead={<span className="size-4 rounded-[3px]" style={{ backgroundColor: backgroundValue(color.id) }} />}
							onSelect={() => colorBlock(editor, pos, { kind: "background", color: color.id })}
						>
							{color.label} background
						</MenuItem>
					))}
					{none ? <p className={cn("m-0 px-2 py-1.5 text-[13px]", menuMutedClass)}>No actions found</p> : null}
				</>
			) : (
				<>
					{turnable ? (
						<MenuSub icon={TurnIntoIcon} label="Turn into">
							{TURN_TARGETS.map(turnItem)}
						</MenuSub>
					) : null}
					{colorable ? (
						<MenuSub icon={ColorIcon} label="Color">
							<ColorMenuItems
								background={callout ? node.attrs.color : undefined}
								onBackground={(color) => colorBlock(editor, pos, { kind: "background", color })}
								onText={(color) => colorBlock(editor, pos, { kind: "text", color })}
								text={callout ? node.attrs.textColor : undefined}
							/>
						</MenuSub>
					) : null}
					{actions.map(actionItem)}
					<MenuSeparator />
				</>
			)}
			{found.remove ? (
				<MenuItem danger icon={TrashIcon} onSelect={remove} shortcut="Del">
					Delete
				</MenuItem>
			) : null}
		</MenuContent>
	);
}
