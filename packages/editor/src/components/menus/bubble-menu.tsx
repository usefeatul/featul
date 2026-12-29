import { overlayDialogClass, overlayInnerClass, overlayRoundedClass, overlayRoundedInnerClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { useCurrentEditor } from "@tiptap/react";
import {
	BubbleMenu as TiptapBubbleMenu,
	type BubbleMenuProps as TiptapBubbleMenuProps,
} from "@tiptap/react/menus";
import { TextIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useCallback } from "react";
import { isCustomNodeSelected, isTextSelected } from "../../lib/utils";

export type EditorBubbleMenuProps = Omit<TiptapBubbleMenuProps, "editor"> & {
	/** `plain`: one flat bar of buttons, no "Text" header. */
	variant?: "default" | "plain";
};

/**
 * Bubble Menu Component
 *
 * A floating menu that appears when text is selected in the editor.
 * Displays formatting options like text styles, marks, and other tools.
 * Automatically positions itself above the selected text using Floating UI.
 *
 * The menu will not appear when custom nodes (like YouTube embeds, code blocks, etc.) are selected.
 *
 * @example
 * ```tsx
 * <EditorBubbleMenu>
 *   <EditorMarkBold />
 *   <EditorMarkItalic />
 * </EditorBubbleMenu>
 * ```
 */
export const EditorBubbleMenu = ({
	className,
	children,
	shouldShow: customShouldShow,
	variant = "default",
	...props
}: EditorBubbleMenuProps) => {
	const { editor } = useCurrentEditor();

	const shouldShow = useCallback(
		(
			props: Parameters<NonNullable<TiptapBubbleMenuProps["shouldShow"]>>[0],
		) => {
			if (!editor || !props.view || editor.view.dragging) {
				return false;
			}

			// If a custom shouldShow is provided, check it first
			if (customShouldShow) {
				const customResult = customShouldShow(props);
				if (!customResult) {
					return false;
				}
			}

			const fromPos = props.from ?? 0;
			const domAtPos = props.view.domAtPos(fromPos).node as HTMLElement | null;
			const nodeDOM = props.view.nodeDOM(fromPos) as HTMLElement | null;
			const node = nodeDOM ?? domAtPos;

			// Don't show bubble menu if a custom node is selected
			if (isCustomNodeSelected(editor, node)) {
				return false;
			}

			// Only show if text is actually selected
			return isTextSelected({ editor });
		},
		[editor, customShouldShow],
	);

	if (variant === "plain") {
		return (
			<TiptapBubbleMenu
				className={cn(
					"z-50 flex items-center gap-0.5 rounded-[8px] bg-white p-[3px] [&_button]:h-7 [&_button]:min-w-7 [&_button]:rounded-[5px] [&_button:hover]:bg-[#37352F]/[0.06] dark:[&_button:hover]:bg-white/[0.055] text-[#37352F] shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_4px_10px_rgba(15,15,15,0.06),0_12px_32px_rgba(15,15,15,0.08)] dark:bg-[#252525] dark:text-[#D4D4D4] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.4)]",
					className,
				)}
				editor={editor ?? undefined}
				shouldShow={shouldShow}
				data-bubble-menu="true"
				{...props}
			>
				{children}
			</TiptapBubbleMenu>
		);
	}

	return (
		<TiptapBubbleMenu
			className={cn(
				overlayDialogClass,
				overlayRoundedClass,
				"z-50 flex flex-col gap-2",
				className,
			)}
			editor={editor ?? undefined}
			shouldShow={shouldShow}
			data-bubble-menu="true"
			{...props}
		>
			<div className="flex items-center gap-2 px-2 py-0.5 text-sm font-normal">
				<TextIcon className="size-3.5 text-primary" />
				Text
			</div>
			<div className={cn(overlayInnerClass, overlayRoundedInnerClass, "flex items-center gap-0.5 p-0.5")}>
				{children}
			</div>
		</TiptapBubbleMenu>
	);
};
