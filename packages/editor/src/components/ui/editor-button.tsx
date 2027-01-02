import { EditorTip } from "./editor-tip";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { useCurrentEditor } from "@tiptap/react";
import { RemoveFormattingIcon } from "lucide-react";
import type { EditorButtonProps } from "../../types";
import { CheckIcon } from "./glyphs";
import { menuRowClass } from "./menu";

/**
 * Base Button Component for Editor Toolbar
 * Used in BubbleMenu and other UI components
 */
export const BubbleMenuButton = ({
	name,
	isActive,
	command,
	icon: Icon,
	hideName,
}: EditorButtonProps) => {
	// With its name it is a row of a menu, which draws the highlight behind it.
	if (!hideName) {
		return (
			<button className={menuRowClass} onClick={() => command()} type="button">
				<Icon className="shrink-0 text-muted-foreground" size={16} />
				<span className="flex-1 pr-4">{name}</span>
				{isActive() ? <CheckIcon className="shrink-0" size={14} /> : null}
			</button>
		);
	}

	return (
		<EditorTip label={name}>
			<Button
				aria-pressed={isActive() || undefined}
				className={cn(
					"flex size-8.5 items-center justify-center rounded-md px-0",
					isActive()
						? "text-foreground"
						: "text-muted-foreground hover:text-foreground",
				)}
				onClick={() => command()}
				size="sm"
				variant="plain"
			>
				<Icon
					className={cn(
						"shrink-0",
						isActive() ? "text-foreground" : "text-muted-foreground",
					)}
					size={14}
				/>
			</Button>
		</EditorTip>
	);
};

/**
 * Clear Formatting Button
 *
 * Button that removes all formatting (marks and node styles) from the selected text.
 * Resets the selection to plain text/paragraph format.
 *
 * @example
 * ```tsx
 * <EditorClearFormatting />
 * <EditorClearFormatting hideName />
 * ```
 */
export type EditorClearFormattingProps = Pick<EditorButtonProps, "hideName">;

export const EditorClearFormatting = ({
	hideName = true,
}: EditorClearFormattingProps) => {
	const { editor } = useCurrentEditor();

	if (!editor) {
		return null;
	}

	return (
		<BubbleMenuButton
			command={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
			hideName={hideName}
			icon={RemoveFormattingIcon}
			isActive={() => false}
			name="Clear Formatting"
		/>
	);
};
