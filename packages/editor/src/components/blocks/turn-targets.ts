import type { ComponentType } from "react";
import type { TurnTarget } from "../../lib/blocks";
import {
	BulletListIcon,
	CalloutIcon,
	CodeIcon,
	type GlyphProps,
	Heading1Icon,
	Heading2Icon,
	Heading3Icon,
	NumberedListIcon,
	QuoteIcon,
	TextIcon,
	TodoIcon,
} from "../ui/glyphs";

export const TURN_TARGETS: { id: TurnTarget; label: string; icon: ComponentType<GlyphProps> }[] = [
	{ id: "text", label: "Text", icon: TextIcon },
	{ id: "heading1", label: "Heading 1", icon: Heading1Icon },
	{ id: "heading2", label: "Heading 2", icon: Heading2Icon },
	{ id: "heading3", label: "Heading 3", icon: Heading3Icon },
	{ id: "bulletList", label: "Bulleted list", icon: BulletListIcon },
	{ id: "orderedList", label: "Numbered list", icon: NumberedListIcon },
	{ id: "taskList", label: "To-do list", icon: TodoIcon },
	{ id: "quote", label: "Quote", icon: QuoteIcon },
	{ id: "callout", label: "Callout", icon: CalloutIcon },
	{ id: "code", label: "Code", icon: CodeIcon },
];
