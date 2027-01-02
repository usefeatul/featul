import { Extension } from "@tiptap/core";
import { currentBlockPos, duplicateBlock, isListItem } from "../lib/blocks";

/** Notion's block shortcuts. Above the list keymaps, so Backspace gets here first. */
export const BlockKeys = Extension.create({
	name: "blockKeys",
	priority: 200,

	addKeyboardShortcuts() {
		return {
			"Mod-d": ({ editor }) => {
				const pos = currentBlockPos(editor.state);
				if (pos === null) return false;
				duplicateBlock(editor, pos);
				return true;
			},

			// Ticks the to-do the caret is in; elsewhere the page keeps the shortcut.
			"Mod-Enter": ({ editor }) => {
				if (!editor.isActive("taskItem")) return false;
				return editor.commands.updateAttributes("taskItem", {
					checked: !editor.getAttributes("taskItem").checked,
				});
			},

			// At the start of an item, Backspace drops the marker and keeps the text.
			Backspace: ({ editor }) => {
				const { empty, $from } = editor.state.selection;
				if (!empty || $from.parentOffset > 0 || $from.depth < 2 || $from.index(-1) > 0) return false;
				const item = $from.node(-1);
				return isListItem(item) && editor.commands.liftListItem(item.type.name);
			},
		};
	},
});
