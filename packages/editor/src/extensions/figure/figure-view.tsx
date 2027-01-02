import type { NodeViewProps } from "@tiptap/core";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { MediaFrame } from "../../components/blocks/media-frame";
import { EditorNodeViewWrapper } from "../../components/shared/node-view-wrapper";
import { AltTextIcon, CopyIcon, ReplaceIcon, TrashIcon, WidthIcon } from "../../components/ui/glyphs";
import { menuFieldClass, MenuItem, MenuSeparator, MenuSub } from "../../components/ui/menu";
import { deleteBlock, duplicateBlock } from "../../lib/blocks";
import { getSafeImageSrc } from "../../lib/safe-url";
import { asAlign, asWidth } from "../shared/media";
import type { ImageUploadOptions } from "../../types";

export const FigureView = ({ node, updateAttributes, editor, getPos }: NodeViewProps) => {
	const { src, alt, caption, width, align } = node.attrs as Record<string, string | null>;
	const safeSrc = getSafeImageSrc(src);
	const file = useRef<HTMLInputElement>(null);
	const [replacing, setReplacing] = useState(false);
	const upload = (editor.storage as unknown as { imageUpload?: { options: ImageUploadOptions } }).imageUpload?.options
		.upload;

	const at = (run: (pos: number) => void) => () => {
		const pos = getPos();
		if (typeof pos === "number") run(pos);
	};

	const replace = async (picked: File) => {
		if (!upload) return;
		setReplacing(true);
		try {
			const url = await upload(picked);
			if (url) updateAttributes({ src: url });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to upload image");
		} finally {
			setReplacing(false);
		}
	};

	return (
		<EditorNodeViewWrapper className="featul-figure-node" data-drag-handle>
			<MediaFrame
				align={asAlign(align)}
				caption={caption ?? ""}
				editable={editor.isEditable}
				menu={
					<>
						<MenuSub icon={AltTextIcon} label="Alt text">
							<input
								aria-label="Alt text"
								className={`${menuFieldClass} w-60 px-2 py-1.5`}
								defaultValue={alt ?? ""}
								onChange={(event) => updateAttributes({ alt: event.target.value })}
								onKeyDown={(event) => {
									if (event.key !== "Escape") event.stopPropagation();
								}}
								placeholder="Describe the image…"
							/>
						</MenuSub>
						{upload ? (
							<MenuItem icon={ReplaceIcon} onSelect={() => file.current?.click()}>
								Replace
							</MenuItem>
						) : null}
						{asWidth(width) < 100 ? (
							<MenuItem icon={WidthIcon} onSelect={() => updateAttributes({ width: "100", widthUnit: "percent" })}>
								Full width
							</MenuItem>
						) : null}
						<MenuItem icon={CopyIcon} onSelect={at((pos) => duplicateBlock(editor, pos))}>
							Duplicate
						</MenuItem>
						<MenuSeparator />
						<MenuItem danger icon={TrashIcon} onSelect={at((pos) => deleteBlock(editor, pos))}>
							Delete
						</MenuItem>
					</>
				}
				onChange={({ width: next, ...attrs }) =>
					updateAttributes(next === undefined ? attrs : { ...attrs, width: String(next), widthUnit: "percent" })
				}
				open={safeSrc ? { href: safeSrc, label: "Open original" } : undefined}
				width={asWidth(width)}
			>
				<img alt={alt ?? ""} className={replacing ? "w-full opacity-50" : "w-full"} src={safeSrc ?? undefined} />
			</MediaFrame>
			<input
				accept="image/*"
				aria-label="Replace image"
				hidden
				onChange={(event) => {
					const picked = event.target.files?.[0];
					event.target.value = "";
					if (picked) void replace(picked);
				}}
				ref={file}
				type="file"
			/>
		</EditorNodeViewWrapper>
	);
};
