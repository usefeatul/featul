import { EditorTip } from "../ui/editor-tip";
import { Button } from "@featul/ui/components/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@featul/ui/components/popover";
import { overlayDialogClass, overlayInnerClass, overlayRoundedClass, overlayRoundedInnerClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { Palette } from "lucide-react";
import { useCallback } from "react";
import type { EditorButtonProps } from "../../types";
import { ColorPicker } from "../color-picker";

export type EditorMarkTextColorProps = Pick<EditorButtonProps, "hideName">;

/**
 * Text Color Mark Button
 *
 * Button that opens a color picker to change the text color of the selected text.
 * Uses a Popover to display the ColorPicker component.
 * Active when the selection has a text color applied.
 *
 * @example
 * ```tsx
 * <EditorMarkTextColor />
 * <EditorMarkTextColor hideName />
 * ```
 */
export const EditorMarkTextColor = ({
	hideName = true,
}: EditorMarkTextColorProps) => {
	const { editor } = useCurrentEditor();

	const currentColor = useEditorState({
		editor,
		selector: (ctx) =>
			ctx.editor?.getAttributes("textStyle")?.color || undefined,
	});

	const isActive = Boolean(currentColor);

	const handleColorChange = useCallback(
		(color: string) => {
			if (!editor) {
				return;
			}
			editor.chain().focus().setColor(color).run();
		},
		[editor],
	);

	const handleClearColor = useCallback(() => {
		if (!editor) {
			return;
		}
		editor.chain().focus().unsetColor().run();
	}, [editor]);

	if (!editor) {
		return null;
	}

	// Check if Color extension is available
	const hasColorExtension = editor.can().setColor("#000000");

	if (!hasColorExtension) {
		return null;
	}

	return (
		<Popover modal>
			<EditorTip label="Text color" off={!hideName}>
				<PopoverTrigger asChild>
					<Button
						className={cn(
							hideName
								? "h-8.5 w-8.5 rounded-md px-0"
								: "h-8.5 w-full rounded-md px-2.5",
							isActive &&
								"bg-primary/20 text-primary hover:bg-primary/30 hover:text-primary",
						)}
						size="sm"
						type="button"
						variant="plain"
					>
						<Palette
							className={cn(
								"shrink-0",
								isActive ? "text-primary" : "text-muted-foreground",
							)}
							size={14}
						/>
						{!hideName && <span className="flex-1 text-left">Text Color</span>}
					</Button>
				</PopoverTrigger>
			</EditorTip>
			<PopoverContent
				unstyled
				align="start"
				onOpenAutoFocus={(event) => event.preventDefault()}
				side="top"
				sideOffset={8}
				className={cn(
					overlayDialogClass,
					overlayRoundedClass,
					"z-[100] flex w-80 flex-col gap-2 text-popover-foreground outline-hidden",
					"data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
				)}
			>
				<div className="flex items-center gap-2 px-2 py-0.5 text-sm font-normal">
					<Palette className="size-3.5 text-primary" />
					Text color
				</div>
				<div className={cn(overlayInnerClass, overlayRoundedInnerClass, "px-4 py-3")}>
					<ColorPicker
						color={currentColor}
						onChange={handleColorChange}
						onClear={handleClearColor}
					/>
				</div>
			</PopoverContent>
		</Popover>
	);
};
